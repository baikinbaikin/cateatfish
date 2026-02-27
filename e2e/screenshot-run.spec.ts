import { test, expect, Page } from '@playwright/test';

const TILE_SIZE = 40;
const BOARD_OFFSET_X = 0;
const BOARD_OFFSET_Y = 310;
const SCREENSHOT_DIR = './e2e-screenshots';

function tileCenter(row: number, col: number) {
  return {
    x: BOARD_OFFSET_X + col * TILE_SIZE + TILE_SIZE / 2,
    y: BOARD_OFFSET_Y + row * TILE_SIZE + TILE_SIZE / 2,
  };
}

/** Inject save data to unlock all levels before game loads */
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
  // Wait for BootScene fadeIn(300) + delay(400) + fadeOut(300) + MainMenu fadeIn(300)
  await page.waitForTimeout(2500);
}

/** Click using page.mouse directly (more reliable with Phaser) */
async function click(page: Page, x: number, y: number) {
  await page.mouse.click(x, y);
}

/** Perform a swipe gesture using page.mouse directly */
async function swipe(
  page: Page,
  fromX: number, fromY: number,
  toX: number, toY: number,
) {
  await page.mouse.move(fromX, fromY);
  await page.mouse.down();
  const steps = 5;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    await page.mouse.move(
      fromX + (toX - fromX) * t,
      fromY + (toY - fromY) * t,
    );
  }
  await page.mouse.up();
}

// START button: GAME_WIDTH/2=180, GAME_HEIGHT/2+60=380
const START_BTN = { x: 180, y: 380 };
// Level buttons: y = 130 + i*110 → Level 1 y=130, Level 2 y=240, Level 3 y=350
const LEVEL_1_BTN = { x: 180, y: 130 };
const LEVEL_3_BTN = { x: 180, y: 350 };

test('Screenshot walkthrough: diagonal mode in Level 3', async ({ page }) => {
  // 1. Unlock all levels + load game
  await page.goto('/');
  await unlockAllLevels(page);
  await page.reload();
  await waitForCanvas(page);
  await page.screenshot({ path: `${SCREENSHOT_DIR}/01-main-menu.png` });

  // 2. Click START → Level Select (with fadeOut 300ms + fadeIn 300ms)
  await click(page, START_BTN.x, START_BTN.y);
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${SCREENSHOT_DIR}/02-level-select.png` });

  // 3. Click Level 3 (Dragon Peak) → Battle Scene
  await click(page, LEVEL_3_BTN.x, LEVEL_3_BTN.y);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${SCREENSHOT_DIR}/03-level3-battle-start.png` });

  // 4. Select tile at (3,3)
  const tile33 = tileCenter(3, 3);
  await click(page, tile33.x, tile33.y);
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${SCREENSHOT_DIR}/04-tile-selected.png` });

  // 5. Diagonal swipe: (3,3) → (4,4) down-right
  const tile44 = tileCenter(4, 4);
  await swipe(page, tile33.x, tile33.y, tile44.x, tile44.y);
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${SCREENSHOT_DIR}/05-after-diagonal-swap.png` });

  // 6. Another diagonal swipe: (2,4) → (3,3) down-left
  const tile24 = tileCenter(2, 4);
  await click(page, tile24.x, tile24.y);
  await page.waitForTimeout(300);
  const tile33b = tileCenter(3, 3);
  await swipe(page, tile24.x, tile24.y, tile33b.x, tile33b.y);
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${SCREENSHOT_DIR}/06-after-second-diagonal.png` });

  // 7. Another diagonal: (1,4) → (0,5) up-right
  const tile14 = tileCenter(1, 4);
  await click(page, tile14.x, tile14.y);
  await page.waitForTimeout(300);
  const tile05 = tileCenter(0, 5);
  await swipe(page, tile14.x, tile14.y, tile05.x, tile05.y);
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${SCREENSHOT_DIR}/07-after-third-diagonal.png` });

  const canvas = page.locator('canvas');
  await expect(canvas).toBeVisible();
});

test('Screenshot walkthrough: Level 1 (4-dir only) rejects diagonal', async ({ page }) => {
  await page.goto('/');
  await unlockAllLevels(page);
  await page.reload();
  await waitForCanvas(page);

  // Navigate to Level 1
  await click(page, START_BTN.x, START_BTN.y);
  await page.waitForTimeout(1200);
  await click(page, LEVEL_1_BTN.x, LEVEL_1_BTN.y);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${SCREENSHOT_DIR}/08-level1-battle-start.png` });

  // Select tile and try diagonal swipe
  const tile33 = tileCenter(3, 3);
  await click(page, tile33.x, tile33.y);
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${SCREENSHOT_DIR}/09-level1-tile-selected.png` });

  const tile44 = tileCenter(4, 4);
  await swipe(page, tile33.x, tile33.y, tile44.x, tile44.y);
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${SCREENSHOT_DIR}/10-level1-diagonal-rejected.png` });

  const canvas = page.locator('canvas');
  await expect(canvas).toBeVisible();
});
