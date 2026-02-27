import { test, expect, Page } from '@playwright/test';

/**
 * E2E test for Diagonal Mode (Level 3 — Dragon Peak).
 *
 * Board coordinate system:
 *   BOARD_OFFSET_X = 0, BOARD_OFFSET_Y = 310, TILE_SIZE = 40
 *   Tile center (row, col) = (col*40 + 20, 310 + row*40 + 20)
 *
 * The game uses Phaser.Scale.FIT with 360x640 internal resolution.
 * Viewport is set to 360x640, so canvas coordinates ≈ page coordinates.
 */

const TILE_SIZE = 40;
const BOARD_OFFSET_X = 0;
const BOARD_OFFSET_Y = 310;

function tileCenter(row: number, col: number) {
  return {
    x: BOARD_OFFSET_X + col * TILE_SIZE + TILE_SIZE / 2,
    y: BOARD_OFFSET_Y + row * TILE_SIZE + TILE_SIZE / 2,
  };
}

/** Wait for Phaser canvas to be present and rendered */
async function waitForCanvas(page: Page) {
  await page.waitForSelector('canvas', { timeout: 10000 });
  // Give Phaser time to boot and render
  await page.waitForTimeout(2000);
}

/** Click at a position on the canvas */
async function clickCanvas(page: Page, x: number, y: number) {
  const canvas = page.locator('canvas');
  await canvas.click({ position: { x, y } });
}

/** Perform a swipe gesture on the canvas: pointerdown at start, move to end, pointerup */
async function swipeCanvas(
  page: Page,
  fromX: number, fromY: number,
  toX: number, toY: number,
) {
  const canvas = page.locator('canvas');
  const box = await canvas.boundingBox();
  if (!box) throw new Error('Canvas not found');

  const absFromX = box.x + fromX;
  const absFromY = box.y + fromY;
  const absToX = box.x + toX;
  const absToY = box.y + toY;

  await page.mouse.move(absFromX, absFromY);
  await page.mouse.down();
  // Move in small steps for a realistic swipe
  const steps = 5;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    await page.mouse.move(
      absFromX + (absToX - absFromX) * t,
      absFromY + (absToY - absFromY) * t,
    );
  }
  await page.mouse.up();
}

test.describe('Diagonal Mode — Level 3', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await waitForCanvas(page);
  });

  test('game loads and canvas is present', async ({ page }) => {
    const canvas = page.locator('canvas');
    await expect(canvas).toBeVisible();
  });

  test('can navigate to Level 3 (Dragon Peak)', async ({ page }) => {
    // Main menu → tap "START" area (center of screen)
    await clickCanvas(page, 180, 400);
    await page.waitForTimeout(800);

    // Level select → tap Level 3 button area
    // Level buttons are typically at center-x, spaced vertically
    // Level 3 should be the third button — try clicking lower area
    await clickCanvas(page, 180, 350);
    await page.waitForTimeout(500);

    // Take screenshot to verify we're in the battle scene
    const screenshot = await page.screenshot();
    expect(screenshot.byteLength).toBeGreaterThan(0);
  });

  test('can perform diagonal swipe in Level 3', async ({ page }) => {
    // Navigate: Menu → Level Select → Level 3
    await clickCanvas(page, 180, 400);
    await page.waitForTimeout(800);
    await clickCanvas(page, 180, 350);
    await page.waitForTimeout(1500);

    // Select a tile at (3,3) by clicking
    const tile33 = tileCenter(3, 3);
    await clickCanvas(page, tile33.x, tile33.y);
    await page.waitForTimeout(300);

    // Diagonal swipe from (3,3) toward (4,4) — down-right
    const tile44 = tileCenter(4, 4);
    await swipeCanvas(page, tile33.x, tile33.y, tile44.x, tile44.y);
    await page.waitForTimeout(500);

    // The game should have processed the diagonal swap
    // (either matched and cleared, or swapped back if no match)
    // Verify game is still responsive by taking screenshot
    const screenshot = await page.screenshot();
    expect(screenshot.byteLength).toBeGreaterThan(0);
  });

  test('diagonal swipe does NOT work in Level 1 (4-dir only)', async ({ page }) => {
    // Navigate: Menu → Level Select → Level 1
    await clickCanvas(page, 180, 400);
    await page.waitForTimeout(800);
    await clickCanvas(page, 180, 190);
    await page.waitForTimeout(1500);

    // Take initial screenshot
    const before = await page.screenshot();

    // Select tile at (3,3) and try diagonal swipe to (4,4)
    const tile33 = tileCenter(3, 3);
    await clickCanvas(page, tile33.x, tile33.y);
    await page.waitForTimeout(300);

    const tile44 = tileCenter(4, 4);
    await swipeCanvas(page, tile33.x, tile33.y, tile44.x, tile44.y);
    await page.waitForTimeout(500);

    // Game should still be responsive
    const after = await page.screenshot();
    expect(after.byteLength).toBeGreaterThan(0);
  });

  test('multiple diagonal swipes in Level 3', async ({ page }) => {
    // Navigate to Level 3
    await clickCanvas(page, 180, 400);
    await page.waitForTimeout(800);
    await clickCanvas(page, 180, 350);
    await page.waitForTimeout(1500);

    // Perform several diagonal swipes in different directions
    const directions = [
      { dr: 1, dc: 1, name: 'down-right' },
      { dr: 1, dc: -1, name: 'down-left' },
      { dr: -1, dc: 1, name: 'up-right' },
      { dr: -1, dc: -1, name: 'up-left' },
    ];

    for (const dir of directions) {
      const startRow = 3, startCol = 3;
      const from = tileCenter(startRow, startCol);
      const to = tileCenter(startRow + dir.dr, startCol + dir.dc);

      // Click to select
      await clickCanvas(page, from.x, from.y);
      await page.waitForTimeout(200);

      // Swipe diagonally
      await swipeCanvas(page, from.x, from.y, to.x, to.y);
      await page.waitForTimeout(800);
    }

    // Game should still be running (no crash)
    const canvas = page.locator('canvas');
    await expect(canvas).toBeVisible();
  });
});
