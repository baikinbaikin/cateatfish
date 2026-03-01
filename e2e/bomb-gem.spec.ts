import { test, expect, Page } from '@playwright/test';

const BOARD_COLS = 7;
const BOARD_ROWS = 7;
const SCREENSHOT_DIR = './e2e-screenshots';

async function injectSave(page: Page) {
  await page.evaluate(() => {
    const save = {
      gold: 9999,
      unlockedLevels: 99,
      levelStars: { 1: 3, 2: 3 },
      heroIds: ['hero_fire', 'hero_water', 'hero_nature'],
      selectedPartyIds: ['hero_fire', 'hero_water', 'hero_nature'],
      heroInstances: {},
      version: '0.10.0',
      musicVolume: 0,
      sfxVolume: 0,
    };
    localStorage.setItem('matchland_save', JSON.stringify(save));
  });
}

async function waitForCanvas(page: Page) {
  await page.waitForSelector('canvas', { timeout: 10000 });
  await page.waitForTimeout(2500);
}

async function getCanvasBox(page: Page) {
  const box = await page.locator('canvas').boundingBox();
  if (!box) throw new Error('Canvas not found');
  return box;
}

async function clickAt(page: Page, box: { x: number; y: number }, gx: number, gy: number) {
  await page.mouse.click(box.x + gx, box.y + gy);
}

async function getGamePhase(page: Page): Promise<string> {
  return page.evaluate(() => {
    const game = (window as any).phaserGame;
    if (!game) return 'NO_GAME';
    const scene = game.scene.getScene('BattleScene') as any;
    if (!scene) return 'NO_SCENE';
    if (!scene.scene.isActive()) return 'NOT_ACTIVE';
    return scene.phase ?? 'UNKNOWN';
  });
}

async function waitForPhase(page: Page, targets: string[], timeoutMs: number): Promise<string> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const phase = await getGamePhase(page);
    if (targets.includes(phase)) return phase;
    await page.waitForTimeout(300);
  }
  return await getGamePhase(page);
}

async function waitForBattleReady(page: Page, timeoutMs = 15000): Promise<boolean> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const ready = await page.evaluate(() => {
      const game = (window as any).phaserGame;
      if (!game) return false;
      const scene = game.scene.getScene('BattleScene') as any;
      if (!scene || !scene.scene.isActive()) return false;
      if (!scene.battleManager) return false;
      return scene.phase === 'PLAYER';
    });
    if (ready) return true;
    await page.waitForTimeout(300);
  }
  return false;
}

/**
 * Inject board where swapping (2,2)↔(3,2) creates a horizontal 5-RED match:
 *   Row 3: R R G R R B G → after swap (2,2)=R goes to (3,2):
 *   Row 3: R R R R R B G = 5-match RED
 */
async function inject5MatchBoard(page: Page) {
  await page.evaluate(({ ROWS, COLS }) => {
    const game = (window as any).phaserGame;
    if (!game) return;
    const scene = game.scene.getScene('BattleScene') as any;
    if (!scene?.board || !scene.boardRenderer) return;

    const grid = scene.board.getGrid();
    const R = 0, B = 1, G = 2, Y = 3, P = 4;

    // Swap (2,2)↔(3,2): moves R from (2,2) to (3,2)
    // After swap: row 3 = R R R R R B G → 5-match RED
    const pattern: number[][] = [
      [B, G, Y, P, B, G, B],
      [G, Y, P, B, G, B, Y],
      [B, G, R, Y, P, G, B], // (2,2) = R → will swap down
      [R, R, G, R, R, B, G], // (3,2) = G → becomes R after swap
      [Y, P, B, G, Y, P, B],
      [P, B, G, Y, P, B, G],
      [B, G, Y, P, B, G, Y],
    ];

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const tile = grid[r]?.[c];
        if (tile) {
          tile.color = pattern[r][c];
          tile.matched = false;
          tile.special = undefined;
        }
      }
    }

    scene.boardRenderer.createSprites();
  }, { ROWS: BOARD_ROWS, COLS: BOARD_COLS });
}

async function forceSwap(page: Page, r1: number, c1: number, r2: number, c2: number) {
  return page.evaluate(({ r1, c1, r2, c2 }) => {
    const game = (window as any).phaserGame;
    if (!game) return 'NO_GAME';
    const scene = game.scene.getScene('BattleScene') as any;
    if (!scene?.board) return 'NO_SCENE';

    const tileA = scene.board.getTile(r1, c1);
    const tileB = scene.board.getTile(r2, c2);
    if (!tileA || !tileB) return 'NO_TILES';

    scene.trySwap(tileA, tileB);
    return 'OK';
  }, { r1, c1, r2, c2 });
}

/** Check if any tile on the board has special='bomb' */
async function findBombTile(page: Page): Promise<{ row: number; col: number; color: number } | null> {
  return page.evaluate(() => {
    const game = (window as any).phaserGame;
    if (!game) return null;
    const scene = game.scene.getScene('BattleScene') as any;
    if (!scene?.board) return null;

    const grid = scene.board.getGrid();
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const tile = grid[r]?.[c];
        if (tile && tile.special === 'bomb') {
          return { row: r, col: c, color: tile.color };
        }
      }
    }
    return null;
  });
}

/** Set all enemies to very high HP so 5-match damage won't kill them */
async function fortifyEnemies(page: Page) {
  await page.evaluate(() => {
    const game = (window as any).phaserGame;
    if (!game) return;
    const scene = game.scene.getScene('BattleScene') as any;
    if (!scene?.battleManager) return;
    for (const enemy of scene.battleManager.enemies) {
      enemy.hp = 99999;
      enemy.maxHp = 99999;
    }
  });
}

const NAV_BATTLE = { x: 135, y: 590 };
const LEVEL_1_BTN = { x: 180, y: 124 };

test.describe('Bomb Gem — E2E', () => {
  test('5-match should spawn a bomb gem on the board', async ({ page }) => {
    test.setTimeout(120000);

    // 1. Setup
    await page.goto('/');
    await injectSave(page);
    await page.reload();
    await waitForCanvas(page);
    const box = await getCanvasBox(page);

    // 2. Navigate: MainCity → Battle → Level 1
    await clickAt(page, box, NAV_BATTLE.x, NAV_BATTLE.y);
    await page.waitForTimeout(1500);
    await clickAt(page, box, LEVEL_1_BTN.x, LEVEL_1_BTN.y);
    await page.waitForTimeout(1000);

    const ready = await waitForBattleReady(page);
    expect(ready).toBe(true);

    // 3. Fortify enemies so 5-match damage won't kill them and cause wave/battle end
    await fortifyEnemies(page);

    // 4. Inject 5-match board
    await inject5MatchBoard(page);
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/bomb-01-injected-board.png` });

    // 5. No bomb yet
    let bomb = await findBombTile(page);
    expect(bomb).toBeNull();

    // 6. Force swap (2,2)↔(3,2) → 5-RED match
    const swapResult = await forceSwap(page, 2, 2, 3, 2);
    expect(swapResult).toBe('OK');

    // 7. Wait for chain timer (5s) + resolution
    await page.waitForTimeout(6500);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/bomb-02-during-resolve.png` });

    // 8. Wait for resolution to complete
    const finalPhase = await waitForPhase(page, ['PLAYER', 'RESULT'], 20000);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/bomb-03-after-resolve.png` });

    // 9. Check bomb exists on the board
    bomb = await findBombTile(page);
    console.log('Bomb tile:', bomb);
    console.log('Final phase:', finalPhase);

    // The 5-match should have spawned a RED bomb
    // With fortified enemies, battle should still be in PLAYER phase
    expect(bomb).not.toBeNull();
    expect(bomb!.color).toBe(0); // RED = 0
  });
});
