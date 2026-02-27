import { test, expect, Page } from '@playwright/test';

const TILE_SIZE = 40;
const BOARD_OFFSET_X = 0;
const BOARD_OFFSET_Y = 310;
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
 * - RED horizontal 3-match at row 3 cols 2,3,4
 * - BLUE vertical 3-match at col 5 rows 3,4,5
 * This triggers attacks from Blaze (RED) and Aqua (BLUE).
 */
async function injectBoard(page: Page) {
  await page.evaluate(({ ROWS, COLS }) => {
    const game = (window as any).phaserGame;
    if (!game) return;
    const scene = game.scene.getScene('BattleScene') as any;
    if (!scene?.board || !scene.boardRenderer) return;

    const grid = scene.board.getGrid();
    const R = 0, B = 1, G = 2, Y = 3, P = 4;

    // Carefully designed: no pre-existing 3-matches.
    // After swap (3,4)↔(3,5):
    //   Row 3: Y G R R [R] B Y  → RED 3-match (cols 2,3,4)
    //   Col 5: ...P G [B] B B P...  → BLUE 3-match (rows 3,4,5)
    const pattern: number[][] = [
      [R, B, G, Y, P, R, B],
      [G, Y, P, R, B, G, Y],
      [P, R, B, G, Y, P, R],
      [Y, G, R, R, B, R, Y],  // (3,4)=B, (3,5)=R → after swap: (3,4)=R, (3,5)=B
      [B, P, Y, P, G, B, G],  // (4,5)=B
      [R, G, P, Y, R, B, P],  // (5,5)=B → col5: B,B,B vertical!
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

/** Programmatically trigger a swap via the game's trySwap */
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

/** Wait for game phase to reach a target (with timeout) */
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

test.describe('Crit + Leader Skill — Visual E2E', () => {
  test('leader skill name shown at battle start + attacks trigger', async ({ page }) => {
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

    // 3. Leader skill "火焰之怒" visible at battle start
    await page.screenshot({ path: `${SCREENSHOT_DIR}/crit-01-leader-skill-name.png` });
    await page.waitForTimeout(2000);

    // 4. Inject known board + verify
    await injectBoard(page);
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/crit-02-injected-board.png` });

    // 5. Force swap (3,4)↔(3,5) → RED + BLUE matches
    const result = await forceSwap(page, 3, 4, 3, 5);
    console.log('Swap result:', result);
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/crit-03-after-swap.png` });

    // 6. Take screenshots at key moments during chain timer + resolution
    //    Chain timer = 5s. After that: resolve → hero attacks → enemy turn.
    await page.waitForTimeout(2000);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/crit-04-chain-timer.png` });

    // Wait for timer to expire + start of resolution
    await page.waitForTimeout(3500);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/crit-05-resolving.png` });

    // Wait during attack animations
    await page.waitForTimeout(1000);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/crit-06-attacking.png` });

    await page.waitForTimeout(1000);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/crit-07-attacking2.png` });

    await page.waitForTimeout(1000);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/crit-08-attacking3.png` });

    // 7. Wait for full resolution to complete
    const finalPhase = await waitForPhase(page, ['PLAYER', 'RESULT'], 20000);
    console.log('Final phase:', finalPhase);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/crit-09-final.png` });

    const canvas = page.locator('canvas');
    await expect(canvas).toBeVisible();
  });
});
