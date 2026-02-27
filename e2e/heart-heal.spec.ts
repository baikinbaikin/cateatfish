import { test, expect, Page } from '@playwright/test';

const TILE_SIZE = 40;
const BOARD_COLS = 7;
const BOARD_ROWS = 7;
const SCREENSHOT_DIR = './e2e-screenshots';

async function unlockAllLevels(page: Page) {
  await page.evaluate(() => {
    const save = {
      gold: 999,
      unlockedLevels: 99,
      levelStars: { 1: 3, 2: 3 },
      heroIds: ['hero_fire', 'hero_water', 'hero_nature'],
      version: '0.6.0',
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
    return scene.phase ?? 'UNKNOWN';
  });
}

/**
 * Inject board where swapping (3,4)↔(3,5) creates:
 * - HEART horizontal 3-match at row 3 cols 2,3,4
 * No other colors form 3-matches, so no attack — only healing.
 */
async function injectBoardWithHearts(page: Page) {
  await page.evaluate(({ ROWS, COLS }) => {
    const game = (window as any).phaserGame;
    if (!game) return;
    const scene = game.scene.getScene('BattleScene') as any;
    if (!scene?.board || !scene.boardRenderer) return;

    const grid = scene.board.getGrid();
    const R = 0, B = 1, G = 2, Y = 3, P = 4, H = 5;

    // After swap (3,4)↔(3,5):
    //   Row 3: Y G H H [H] R Y  → HEART 3-match (cols 2,3,4)
    // No other 3-matches exist.
    const pattern: number[][] = [
      [R, B, G, Y, P, R, B],
      [G, Y, P, R, B, G, Y],
      [P, R, B, G, Y, P, R],
      [Y, G, H, H, R, H, Y],  // (3,4)=R, (3,5)=H → after swap: (3,4)=H, (3,5)=R → row3 cols 2,3,4 = H,H,H
      [B, P, Y, P, G, R, G],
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

/** Reduce all hero HP to test visible healing */
async function reduceHeroHp(page: Page) {
  await page.evaluate(() => {
    const game = (window as any).phaserGame;
    if (!game) return;
    const scene = game.scene.getScene('BattleScene') as any;
    if (!scene?.battleManager) return;

    for (const hero of scene.battleManager.heroes) {
      hero.hp = hero.maxHp - 200;
    }
    scene.heroRenderer.updateAll(scene.battleManager.heroes);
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

async function waitForPhase(page: Page, targets: string[], timeoutMs: number): Promise<string> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const phase = await getGamePhase(page);
    if (targets.includes(phase)) return phase;
    await page.waitForTimeout(500);
  }
  return await getGamePhase(page);
}

const START_BTN = { x: 180, y: 380 };
const LEVEL_1_BTN = { x: 180, y: 130 };

test.describe('Heart Heal — Visual E2E', () => {
  test('HEART 3-match triggers heal visual feedback', async ({ page }) => {
    test.setTimeout(120000);

    // 1. Unlock + load
    await page.goto('/');
    await unlockAllLevels(page);
    await page.reload();
    await waitForCanvas(page);
    const box = await getCanvasBox(page);

    // 2. Navigate to Level 1
    await clickAt(page, box, START_BTN.x, START_BTN.y);
    await page.waitForTimeout(1200);
    await clickAt(page, box, LEVEL_1_BTN.x, LEVEL_1_BTN.y);
    await page.waitForTimeout(500);

    // 3. Reduce hero HP so healing is visible
    await reduceHeroHp(page);
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/heal-01-reduced-hp.png` });

    // 4. Inject board with HEART gems
    await injectBoardWithHearts(page);
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/heal-02-injected-board.png` });

    // 5. Force swap (3,4)↔(3,5) → HEART 3-match
    const result = await forceSwap(page, 3, 4, 3, 5);
    console.log('Swap result:', result);
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/heal-03-after-swap.png` });

    // 6. Wait for chain timer + resolution
    await page.waitForTimeout(5500);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/heal-04-resolving.png` });

    // 7. Capture heal animation (green numbers + HEAL! text)
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/heal-05-heal-animation.png` });

    await page.waitForTimeout(1000);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/heal-06-after-heal.png` });

    // 8. Wait for full resolution
    const finalPhase = await waitForPhase(page, ['PLAYER', 'RESULT'], 20000);
    console.log('Final phase:', finalPhase);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/heal-07-final.png` });

    const canvas = page.locator('canvas');
    await expect(canvas).toBeVisible();
  });
});
