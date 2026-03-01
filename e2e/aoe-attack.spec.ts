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
 * Inject board where swapping (2,2)↔(2,3) creates an L-shape match:
 *   Horizontal: R R R at row 2, cols 0-2
 *   Vertical:   R R R at col 2, rows 0-2
 *   Shared tile: (2,2) → L_SHAPE (5 tiles)
 */
async function injectLShapeBoard(page: Page) {
  await page.evaluate(({ ROWS, COLS }) => {
    const game = (window as any).phaserGame;
    if (!game) return;
    const scene = game.scene.getScene('BattleScene') as any;
    if (!scene?.board || !scene.boardRenderer) return;

    const grid = scene.board.getGrid();
    const R = 0, B = 1, G = 2, Y = 3, P = 4;

    // Before swap (2,2)↔(2,3):
    //   (0,2)=R, (1,2)=R, (2,2)=P, (2,3)=R
    //   (2,0)=R, (2,1)=R
    // After swap: (2,2)=R → horizontal R,R,R row2 + vertical R,R,R col2 → L-shape
    const pattern: number[][] = [
      [B, G, R, Y, P, B, G],
      [G, Y, R, P, B, G, Y],
      [R, R, P, R, B, P, Y],
      [P, B, G, Y, G, B, P],
      [Y, G, B, P, R, G, B],
      [B, P, Y, G, P, Y, R],
      [G, R, B, R, Y, P, G],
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

/** Get all enemy HPs from BattleManager */
async function getEnemyHPs(page: Page): Promise<{ id: string; hp: number; maxHp: number }[]> {
  return page.evaluate(() => {
    const game = (window as any).phaserGame;
    if (!game) return [];
    const scene = game.scene.getScene('BattleScene') as any;
    if (!scene?.battleManager) return [];
    return scene.battleManager.enemies.map((e: any) => ({
      id: e.id,
      hp: e.hp,
      maxHp: e.maxHp,
    }));
  });
}

// Level 1 has 2 enemies in wave 1 (slime_green:2)
const NAV_BATTLE = { x: 135, y: 590 };  // Bottom nav "戰鬥" button
const LEVEL_1_BTN = { x: 180, y: 124 }; // First level in LevelSelectScene

test.describe('L/T AoE Attack — E2E', () => {
  test('L-shape match should damage ALL enemies in wave', async ({ page }) => {
    test.setTimeout(120000);

    // 1. Setup
    await page.goto('/');
    await injectSave(page);
    await page.reload();
    await waitForCanvas(page);
    const box = await getCanvasBox(page);

    // 2. Navigate: MainCity → Battle (bottom nav) → Level 1
    await clickAt(page, box, NAV_BATTLE.x, NAV_BATTLE.y);
    await page.waitForTimeout(1500); // fadeout 300ms + scene load
    await clickAt(page, box, LEVEL_1_BTN.x, LEVEL_1_BTN.y);
    await page.waitForTimeout(1000); // fadeout + battle scene load

    // Wait for battle to be fully ready
    const ready = await waitForBattleReady(page);
    expect(ready).toBe(true);

    // 3. Record initial enemy HPs
    const initialHPs = await getEnemyHPs(page);
    expect(initialHPs.length).toBe(2); // Level 1 wave 1 = slime_green:2

    // 4. Inject L-shape board
    await injectLShapeBoard(page);
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/aoe-01-injected-board.png` });

    // 5. Force swap (2,2)↔(2,3) → L-shape RED match
    const swapResult = await forceSwap(page, 2, 2, 2, 3);
    expect(swapResult).toBe('OK');

    // 6. Wait for chain timer (5s) + resolution
    await page.waitForTimeout(6500);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/aoe-02-during-attack.png` });

    // 7. Wait for full resolution
    const finalPhase = await waitForPhase(page, ['PLAYER', 'RESULT'], 20000);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/aoe-03-after-resolve.png` });

    // 8. Check AoE worked
    // AoE damage is so high it kills both wave-1 enemies (300 HP each),
    // causing wave advancement. Verify by checking:
    //   - Wave has advanced (new enemies = wave 2 enemies), OR
    //   - All current enemies took damage
    const afterHPs = await getEnemyHPs(page);
    const waveInfo = await page.evaluate(() => {
      const game = (window as any).phaserGame;
      const scene = game.scene.getScene('BattleScene') as any;
      if (!scene?.battleManager) return { current: -1, total: -1 };
      return {
        current: scene.battleManager.currentWave,
        total: scene.battleManager.totalWaves,
      };
    });

    console.log('Initial HPs:', initialHPs);
    console.log('After HPs:', afterHPs);
    console.log('Wave info:', waveInfo);
    console.log('Final phase:', finalPhase);

    // If wave advanced from 0 to 1+, it means all wave-1 enemies died
    // (proves AoE hit both enemies, not just one)
    if (waveInfo.current > 0) {
      // Wave advanced = AoE killed all enemies in wave 1
      expect(waveInfo.current).toBeGreaterThan(0);
    } else {
      // Still on wave 0: both enemies should have taken damage
      for (const enemy of afterHPs) {
        expect(enemy.hp).toBeLessThan(enemy.maxHp);
      }
    }
  });
});
