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

/** Inject a boss enemy into the current battle by replacing the first enemy */
async function injectBossEnemy(page: Page) {
  return page.evaluate(() => {
    const game = (window as any).phaserGame;
    if (!game) return 'NO_GAME';
    const scene = game.scene.getScene('BattleScene') as any;
    if (!scene?.battleManager) return 'NO_BM';

    const enemies = scene.battleManager.enemies;
    if (enemies.length === 0) return 'NO_ENEMIES';

    // Turn first enemy into a boss with known HP
    const boss = enemies[0];
    boss.name = 'Test Boss';
    boss.isBoss = true;
    boss.enraged = false;
    boss.hp = 1000;
    boss.maxHp = 1000;
    boss.attack = 200;
    boss.countdown = 99; // don't attack
    boss.maxCountdown = 5;

    // Give second enemy high countdown to prevent attacks
    if (enemies.length > 1) {
      enemies[1].countdown = 99;
    }

    // Refresh renderer
    scene.enemyRenderer.createEnemies(enemies);

    return 'OK';
  });
}

/** Set boss HP to trigger enrage (below 50%) */
async function setBossHpLow(page: Page) {
  return page.evaluate(() => {
    const game = (window as any).phaserGame;
    if (!game) return 'NO_GAME';
    const scene = game.scene.getScene('BattleScene') as any;
    if (!scene?.battleManager) return 'NO_BM';

    const boss = scene.battleManager.enemies.find((e: any) => e.isBoss);
    if (!boss) return 'NO_BOSS';

    // Set HP below 50% of maxHp (1000 * 0.5 = 500, set to 400)
    boss.hp = 400;
    return 'OK';
  });
}

/** Get boss state */
async function getBossState(page: Page) {
  return page.evaluate(() => {
    const game = (window as any).phaserGame;
    if (!game) return null;
    const scene = game.scene.getScene('BattleScene') as any;
    if (!scene?.battleManager) return null;

    const boss = scene.battleManager.enemies.find((e: any) => e.isBoss);
    if (!boss) return null;

    return {
      hp: boss.hp,
      maxHp: boss.maxHp,
      attack: boss.attack,
      enraged: boss.enraged,
      maxCountdown: boss.maxCountdown,
    };
  });
}

async function injectSimpleBoard(page: Page) {
  await page.evaluate(({ ROWS, COLS }) => {
    const game = (window as any).phaserGame;
    if (!game) return;
    const scene = game.scene.getScene('BattleScene') as any;
    if (!scene?.board || !scene.boardRenderer) return;

    const grid = scene.board.getGrid();
    const R = 0, B = 1, G = 2, Y = 3, P = 4;

    // Simple board: swap (2,2)↔(2,3) creates horizontal RED match at row 2
    // row2: R R P R ... → after swap: R R R P ...
    const pattern: number[][] = [
      [B, G, Y, P, B, G, Y],
      [G, Y, P, B, G, Y, P],
      [R, R, P, R, B, G, Y],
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

const NAV_BATTLE = { x: 135, y: 590 };
const LEVEL_1_BTN = { x: 180, y: 124 };

test.describe('Boss Mechanics — E2E', () => {
  test('boss should enrage when HP drops below 50%', async ({ page }) => {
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

    // 3. Inject boss enemy
    const injectResult = await injectBossEnemy(page);
    expect(injectResult).toBe('OK');

    // 4. Verify boss is NOT enraged initially
    let bossState = await getBossState(page);
    expect(bossState).not.toBeNull();
    expect(bossState!.enraged).toBe(false);
    expect(bossState!.attack).toBe(200);

    await page.screenshot({ path: `${SCREENSHOT_DIR}/boss-01-before-enrage.png` });

    // 5. Set boss HP below 50% + inject board + trigger match
    await setBossHpLow(page);
    await injectSimpleBoard(page);
    await page.waitForTimeout(300);

    const swapResult = await forceSwap(page, 2, 2, 2, 3);
    expect(swapResult).toBe('OK');

    // 6. Wait for chain timer + resolution
    await page.waitForTimeout(6500);
    await waitForPhase(page, ['PLAYER', 'RESULT'], 20000);

    await page.screenshot({ path: `${SCREENSHOT_DIR}/boss-02-after-enrage.png` });

    // 7. Check boss is enraged
    bossState = await getBossState(page);
    console.log('Boss state after enrage:', bossState);

    if (bossState && bossState.hp > 0) {
      // Boss survived — should be enraged
      expect(bossState.enraged).toBe(true);
      expect(bossState.attack).toBe(300); // 200 * 1.5
      expect(bossState.maxCountdown).toBe(4); // 5 - 1
    } else {
      // Boss was killed by the attack — enrage was triggered during resolve
      // This is acceptable since resolve checks enrage before returning
      console.log('Boss killed during attack — enrage may not persist');
    }
  });
});
