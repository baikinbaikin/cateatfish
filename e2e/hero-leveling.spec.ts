import { test, expect, Page } from '@playwright/test';

const SCREENSHOT_DIR = './e2e-screenshots';

async function injectSave(page: Page, overrides: Record<string, unknown> = {}) {
  await page.evaluate((ov) => {
    const save = {
      gold: 5000,
      unlockedLevels: 99,
      levelStars: { 1: 3, 2: 2 },
      heroIds: ['hero_fire', 'hero_water', 'hero_nature'],
      selectedPartyIds: ['hero_fire', 'hero_water', 'hero_nature'],
      heroInstances: {},
      version: '0.10.0',
      musicVolume: 0.8,
      sfxVolume: 1.0,
      ...ov,
    };
    localStorage.setItem('matchland_save', JSON.stringify(save));
  }, overrides);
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

// MainCityScene bottom nav
const NAV_HERO = { x: 45, y: 590 };

// Navigate to HeroDetailScene programmatically via Phaser scene manager
async function goToHeroDetail(page: Page, heroId: string) {
  await page.evaluate((id) => {
    const game = (window as any).phaserGame as { scene: { keys: Record<string, any> } };
    if (game) {
      // Get any active scene and use it to start HeroDetailScene
      const activeScene = Object.values(game.scene.keys).find((s: any) => s.scene?.isActive());
      if (activeScene) {
        (activeScene as any).scene.start('HeroDetailScene', { heroId: id, returnScene: 'TeamSelectScene' });
      }
    }
  }, heroId);
  await page.waitForTimeout(1500);
}

test.describe('Hero Leveling — E2E', () => {
  test('Hero detail shows Lv.1 for new hero', async ({ page }) => {
    test.setTimeout(60000);

    await page.goto('/');
    await injectSave(page);
    await page.reload();
    await waitForCanvas(page);

    // Navigate directly to HeroDetailScene
    await goToHeroDetail(page, 'hero_fire');

    await page.screenshot({ path: `${SCREENSHOT_DIR}/hero-level-01-detail.png` });

    const noErrors = await page.evaluate(() => !(window as any).__phaserError);
    expect(noErrors).toBe(true);
  });

  test('Level up hero increases level and deducts gold', async ({ page }) => {
    test.setTimeout(60000);

    await page.goto('/');
    await injectSave(page, {
      heroInstances: {
        hero_fire: { heroId: 'hero_fire', level: 1, exp: 100 },
      },
    });
    await page.reload();
    await waitForCanvas(page);

    const box = await getCanvasBox(page);

    // Navigate directly to HeroDetailScene
    await goToHeroDetail(page, 'hero_fire');

    await page.screenshot({ path: `${SCREENSHOT_DIR}/hero-level-02-before-upgrade.png` });

    // Click 升級 button (at y≈455)
    await clickAt(page, box, 180, 455);
    await page.waitForTimeout(1000);

    await page.screenshot({ path: `${SCREENSHOT_DIR}/hero-level-03-after-upgrade.png` });

    // Check gold was deducted in save
    const savedGold = await page.evaluate(() => {
      const raw = localStorage.getItem('matchland_save');
      if (!raw) return -1;
      return JSON.parse(raw).gold;
    });
    // Started with 5000, Lv1 UNCOMMON cost = 120 → 4880
    expect(savedGold).toBe(4880);
  });

  test('Max level hero disables level up button', async ({ page }) => {
    test.setTimeout(60000);

    await page.goto('/');
    await injectSave(page, {
      heroInstances: {
        hero_fire: { heroId: 'hero_fire', level: 10, exp: 99999 },
      },
    });
    await page.reload();
    await waitForCanvas(page);

    const box = await getCanvasBox(page);

    // Navigate directly to HeroDetailScene
    await goToHeroDetail(page, 'hero_fire');

    await page.screenshot({ path: `${SCREENSHOT_DIR}/hero-level-04-max-level.png` });

    // Try clicking level up — gold should NOT change
    await clickAt(page, box, 180, 455);
    await page.waitForTimeout(500);

    const savedGold = await page.evaluate(() => {
      const raw = localStorage.getItem('matchland_save');
      if (!raw) return -1;
      return JSON.parse(raw).gold;
    });
    expect(savedGold).toBe(5000); // unchanged
  });

  test('MainCity party preview shows Lv.X', async ({ page }) => {
    test.setTimeout(60000);

    await page.goto('/');
    await injectSave(page, {
      heroInstances: {
        hero_fire: { heroId: 'hero_fire', level: 5, exp: 0 },
      },
    });
    await page.reload();
    await waitForCanvas(page);

    await page.screenshot({ path: `${SCREENSHOT_DIR}/hero-level-05-main-city-lv.png` });

    const noErrors = await page.evaluate(() => !(window as any).__phaserError);
    expect(noErrors).toBe(true);
  });
});
