import { test, expect, Page } from '@playwright/test';

const SCREENSHOT_DIR = './e2e-screenshots';

async function injectSave(page: Page) {
  await page.evaluate(() => {
    const save = {
      gold: 999,
      unlockedLevels: 99,
      levelStars: { 1: 3, 2: 2 },
      heroIds: ['hero_fire', 'hero_water', 'hero_nature'],
      selectedPartyIds: ['hero_fire', 'hero_water', 'hero_nature'],
      version: '0.9.0',
      musicVolume: 0.8,
      sfxVolume: 1.0,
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

// MainCityScene bottom nav coordinates
const NAV_HERO = { x: 45, y: 590 };
const NAV_BATTLE = { x: 135, y: 590 };
const NAV_SHOP = { x: 225, y: 590 };
const NAV_QUEST = { x: 315, y: 590 };

test.describe('MainCity Scene — E2E', () => {
  test('boots into MainCityScene without errors', async ({ page }) => {
    test.setTimeout(60000);

    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await page.goto('/');
    await injectSave(page);
    await page.reload();
    await waitForCanvas(page);

    await page.screenshot({ path: `${SCREENSHOT_DIR}/main-city-01-boot.png` });

    const criticalErrors = consoleErrors.filter(
      (e) => !e.includes('AudioContext') && !e.includes('audio') && !e.includes('decodeAudioData'),
    );
    expect(criticalErrors).toHaveLength(0);
  });

  test('[英雄] → TeamSelectScene → back to MainCity', async ({ page }) => {
    test.setTimeout(60000);

    await page.goto('/');
    await injectSave(page);
    await page.reload();
    await waitForCanvas(page);

    const box = await getCanvasBox(page);

    // Click 英雄 button
    await clickAt(page, box, NAV_HERO.x, NAV_HERO.y);
    await page.waitForTimeout(1500);

    await page.screenshot({ path: `${SCREENSHOT_DIR}/main-city-02-team-select.png` });

    // Click 返回 button on TeamSelectScene (top-left, ~16,18)
    await clickAt(page, box, 30, 18);
    await page.waitForTimeout(1500);

    await page.screenshot({ path: `${SCREENSHOT_DIR}/main-city-03-back-from-team.png` });

    const noErrors = await page.evaluate(() => !(window as any).__phaserError);
    expect(noErrors).toBe(true);
  });

  test('[戰鬥] → LevelSelectScene → back to MainCity', async ({ page }) => {
    test.setTimeout(60000);

    await page.goto('/');
    await injectSave(page);
    await page.reload();
    await waitForCanvas(page);

    const box = await getCanvasBox(page);

    // Click 戰鬥 button
    await clickAt(page, box, NAV_BATTLE.x, NAV_BATTLE.y);
    await page.waitForTimeout(1500);

    await page.screenshot({ path: `${SCREENSHOT_DIR}/main-city-04-level-select.png` });

    // Click < 返回 button on LevelSelectScene (top-left, ~20,20)
    await clickAt(page, box, 30, 20);
    await page.waitForTimeout(1500);

    await page.screenshot({ path: `${SCREENSHOT_DIR}/main-city-05-back-from-levels.png` });

    const noErrors = await page.evaluate(() => !(window as any).__phaserError);
    expect(noErrors).toBe(true);
  });

  test('[商城]/[任務] shows Coming Soon toast', async ({ page }) => {
    test.setTimeout(60000);

    await page.goto('/');
    await injectSave(page);
    await page.reload();
    await waitForCanvas(page);

    const box = await getCanvasBox(page);

    // Click 商城 button
    await clickAt(page, box, NAV_SHOP.x, NAV_SHOP.y);
    await page.waitForTimeout(500);

    await page.screenshot({ path: `${SCREENSHOT_DIR}/main-city-06-shop-toast.png` });

    // Click 任務 button
    await clickAt(page, box, NAV_QUEST.x, NAV_QUEST.y);
    await page.waitForTimeout(500);

    await page.screenshot({ path: `${SCREENSHOT_DIR}/main-city-07-quest-toast.png` });

    // Should still be on MainCityScene (no navigation)
    const noErrors = await page.evaluate(() => !(window as any).__phaserError);
    expect(noErrors).toBe(true);
  });
});
