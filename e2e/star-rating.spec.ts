import { test, expect, Page } from '@playwright/test';

const BOARD_COLS = 7;
const BOARD_ROWS = 7;
const SCREENSHOT_DIR = './e2e-screenshots';

async function unlockAllLevels(page: Page) {
  await page.evaluate(() => {
    const save = {
      gold: 999,
      unlockedLevels: 99,
      levelStars: {},
      heroIds: ['hero_fire', 'hero_water', 'hero_nature'],
      selectedPartyIds: ['hero_fire', 'hero_water', 'hero_nature'],
      heroInstances: {},
      version: '0.13.0',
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

async function getActiveSceneKey(page: Page): Promise<string> {
  return page.evaluate(() => {
    const game = (window as any).phaserGame;
    if (!game) return 'NO_GAME';
    const scenes = game.scene.getScenes(true);
    return scenes.length > 0 ? scenes[0].scene.key : 'NONE';
  });
}

async function waitForScene(page: Page, sceneKey: string, timeoutMs: number): Promise<boolean> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const key = await getActiveSceneKey(page);
    if (key === sceneKey) return true;
    await page.waitForTimeout(300);
  }
  return false;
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
 * Inject board where swapping (3,4)↔(3,5) creates RED + BLUE matches.
 */
async function injectKillBoard(page: Page) {
  await page.evaluate(({ ROWS, COLS }) => {
    const game = (window as any).phaserGame;
    if (!game) return;
    const scene = game.scene.getScene('BattleScene') as any;
    if (!scene?.board || !scene.boardRenderer) return;

    const grid = scene.board.getGrid();
    const R = 0, B = 1, G = 2, Y = 3, P = 4;

    const pattern: number[][] = [
      [R, B, G, Y, P, R, B],
      [G, Y, P, R, B, G, Y],
      [P, R, B, G, Y, P, R],
      [Y, G, R, R, B, R, Y],
      [B, P, Y, P, G, B, G],
      [R, G, P, Y, R, B, P],
      [Y, P, R, G, Y, P, R],
    ];

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const tile = grid[r]?.[c];
        if (tile) {
          tile.color = pattern[r][c];
          tile.matched = false;
        }
      }
    }

    scene.boardRenderer.createSprites();
  }, { ROWS: BOARD_ROWS, COLS: BOARD_COLS });
}

/** Set all current enemies to 1 HP */
async function weakenEnemies(page: Page) {
  await page.evaluate(() => {
    const game = (window as any).phaserGame;
    if (!game) return;
    const scene = game.scene.getScene('BattleScene') as any;
    if (!scene?.battleManager) return;
    for (const enemy of scene.battleManager.enemies) {
      enemy.hp = 1;
    }
  });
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

async function getSavedStars(page: Page, levelId: number): Promise<number> {
  return page.evaluate((lid) => {
    const raw = localStorage.getItem('matchland_save');
    if (!raw) return -1;
    const save = JSON.parse(raw);
    return save.levelStars?.[lid] ?? 0;
  }, levelId);
}

const NAV_BATTLE = { x: 135, y: 590 };
const LEVEL_1_BTN = { x: 180, y: 124 };

async function navigateToBattle(page: Page) {
  await page.goto('/');
  await unlockAllLevels(page);
  await page.reload();
  await waitForCanvas(page);
  const box = await getCanvasBox(page);
  await clickAt(page, box, NAV_BATTLE.x, NAV_BATTLE.y);
  await page.waitForTimeout(1500);
  await clickAt(page, box, LEVEL_1_BTN.x, LEVEL_1_BTN.y);
  await page.waitForTimeout(1000);
  const ready = await waitForBattleReady(page);
  expect(ready).toBe(true);
  return box;
}

/**
 * Weaken enemies, inject board, force swap, wait for chain resolve.
 * Returns the phase after resolution.
 */
async function doKillRound(page: Page): Promise<string> {
  await weakenEnemies(page);
  await page.waitForTimeout(100);
  await injectKillBoard(page);
  await page.waitForTimeout(200);
  await forceSwap(page, 3, 4, 3, 5);
  // Wait for chain timer to expire (5s) + give buffer
  await page.waitForTimeout(6000);
  // Now wait for resolution to finish → back to PLAYER or scene transition
  const phase = await waitForPhase(page, ['PLAYER', 'RESULT', 'NO_SCENE', 'NOT_ACTIVE'], 15000);
  return phase;
}

/**
 * Run kill rounds until we reach the result scene or give up.
 */
async function winBattle(page: Page, maxRounds = 5): Promise<boolean> {
  for (let i = 0; i < maxRounds; i++) {
    const sceneKey = await getActiveSceneKey(page);
    if (sceneKey === 'BattleResultScene') return true;
    if (sceneKey !== 'BattleScene') return false;

    const phase = await doKillRound(page);
    if (phase === 'NO_SCENE' || phase === 'RESULT' || phase === 'NOT_ACTIVE') {
      // Scene transitioned
      return await waitForScene(page, 'BattleResultScene', 5000);
    }
  }
  return await waitForScene(page, 'BattleResultScene', 5000);
}

test.describe('Star Rating — E2E', () => {
  test('fast kill + all alive → 3★ and time displayed', async ({ page }) => {
    test.setTimeout(120000);

    await navigateToBattle(page);

    const won = await winBattle(page);
    expect(won).toBe(true);
    await page.waitForTimeout(1000);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/star-01-victory-3star.png` });

    // Verify 3 stars saved (fast + all alive)
    const stars = await getSavedStars(page, 1);
    expect(stars).toBe(3);
  });

  test('hero death → ≤2★', async ({ page }) => {
    test.setTimeout(120000);

    await navigateToBattle(page);

    // Kill one hero before winning
    await page.evaluate(() => {
      const game = (window as any).phaserGame;
      if (!game) return;
      const scene = game.scene.getScene('BattleScene') as any;
      if (!scene?.battleManager) return;
      const hero = scene.battleManager.heroes[2];
      if (hero) hero.hp = 0;
      scene.heroRenderer?.updateAll(scene.battleManager.heroes);
    });
    await page.waitForTimeout(200);

    const won = await winBattle(page);
    expect(won).toBe(true);
    await page.waitForTimeout(1000);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/star-02-hero-dead-2star.png` });

    // Should be ≤2 stars since a hero died
    const stars = await getSavedStars(page, 1);
    expect(stars).toBeLessThanOrEqual(2);
    expect(stars).toBeGreaterThanOrEqual(1);
  });

  test('result screen shows elapsed time', async ({ page }) => {
    test.setTimeout(120000);

    await navigateToBattle(page);

    const won = await winBattle(page);
    expect(won).toBe(true);
    await page.waitForTimeout(1000);

    // Read scene data to verify time was passed
    const sceneData = await page.evaluate(() => {
      const game = (window as any).phaserGame;
      if (!game) return null;
      const scene = game.scene.getScene('BattleResultScene') as any;
      if (!scene) return null;
      return {
        victory: scene.victory,
        elapsedMs: scene.elapsedMs,
        allAlive: scene.allAlive,
      };
    });

    expect(sceneData).not.toBeNull();
    expect(sceneData!.victory).toBe(true);
    expect(sceneData!.elapsedMs).toBeGreaterThan(0);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/star-03-time-display.png` });
  });
});
