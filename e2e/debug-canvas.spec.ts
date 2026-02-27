import { test, expect } from '@playwright/test';

test('debug: canvas dimensions and Phaser state', async ({ page }) => {
  await page.goto('/');
  await page.waitForSelector('canvas', { timeout: 10000 });
  await page.waitForTimeout(3000);

  // Get canvas bounding box
  const canvasBox = await page.locator('canvas').boundingBox();
  console.log('Canvas bounding box:', canvasBox);

  // Get canvas internal dimensions
  const dims = await page.evaluate(() => {
    const c = document.querySelector('canvas');
    return {
      cssWidth: c?.clientWidth,
      cssHeight: c?.clientHeight,
      width: c?.width,
      height: c?.height,
      offsetLeft: c?.offsetLeft,
      offsetTop: c?.offsetTop,
      boundingRect: c?.getBoundingClientRect(),
    };
  });
  console.log('Canvas dimensions:', dims);

  // Check current Phaser scene
  const sceneInfo = await page.evaluate(() => {
    const g = (window as any).game ?? (document.querySelector('canvas') as any)?.__phaser_game;
    if (!g) {
      // Try to find Phaser game instance
      return { error: 'No game instance found on window' };
    }
    return {
      scenes: g.scene.scenes.map((s: any) => ({
        key: s.scene.key,
        active: s.scene.isActive,
      })),
    };
  });
  console.log('Scene info:', sceneInfo);

  // Take screenshot
  await page.screenshot({ path: './e2e-screenshots/debug-canvas.png' });
});
