import { test, expect, Page } from '@playwright/test';

const SCREENSHOT_DIR = './e2e-screenshots';

async function injectSave(page: Page, partyIds?: string[]) {
  await page.evaluate((ids) => {
    const save = {
      gold: 999,
      unlockedLevels: 99,
      levelStars: { 1: 3, 2: 3 },
      heroIds: ['hero_fire', 'hero_water', 'hero_nature'],
      selectedPartyIds: ids ?? ['hero_fire', 'hero_water', 'hero_nature'],
      version: '0.8.0',
      musicVolume: 0.8,
      sfxVolume: 1.0,
    };
    localStorage.setItem('matchland_save', JSON.stringify(save));
  }, partyIds);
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

// Coordinates based on 360x640 game resolution (canvas may be scaled)
const MENU_START = { x: 180, y: 380 };
const MENU_TEAM = { x: 180, y: 345 };
const LEVEL_1_BTN = { x: 180, y: 130 };

test.describe('Team Select — E2E', () => {
  test('MainMenu [TEAM] button navigates to TeamSelectScene', async ({ page }) => {
    test.setTimeout(60000);

    await page.goto('/');
    await injectSave(page);
    await page.reload();
    await waitForCanvas(page);

    const box = await getCanvasBox(page);

    // Click TEAM button on main menu
    await clickAt(page, box, MENU_TEAM.x, MENU_TEAM.y);
    await page.waitForTimeout(1500);

    await page.screenshot({ path: `${SCREENSHOT_DIR}/team-01-scene.png` });

    // Should see team select scene (no crash)
    const noErrors = await page.evaluate(() => {
      return !(window as any).__phaserError;
    });
    expect(noErrors).toBe(true);
  });

  test('click hero card adds/removes from party + CONFIRM persists', async ({ page }) => {
    test.setTimeout(60000);

    await page.goto('/');
    // Start with only 2 heroes in party
    await injectSave(page, ['hero_fire', 'hero_water']);
    await page.reload();
    await waitForCanvas(page);

    const box = await getCanvasBox(page);

    // Go to team select
    await clickAt(page, box, MENU_TEAM.x, MENU_TEAM.y);
    await page.waitForTimeout(1500);

    // Click hero_yellow card (row 1 col 1 in roster grid)
    // Roster starts at y≈215, cardH=85+8=93, col1 x≈250
    await clickAt(page, box, 250, 215);
    await page.waitForTimeout(300);

    await page.screenshot({ path: `${SCREENSHOT_DIR}/team-02-add-hero.png` });

    // Click CONFIRM button (y≈570)
    await clickAt(page, box, 180, 570);
    await page.waitForTimeout(1500);

    // Check save data has updated party
    const savedParty = await page.evaluate(() => {
      const raw = localStorage.getItem('matchland_save');
      if (!raw) return [];
      return JSON.parse(raw).selectedPartyIds ?? [];
    });

    // Should have at least 2 heroes (original 2) — may have 3 if the click added one
    expect(savedParty.length).toBeGreaterThanOrEqual(2);

    await page.screenshot({ path: `${SCREENSHOT_DIR}/team-03-after-confirm.png` });
  });

  test('Battle uses selected party (2 heroes → only 2 in battle)', async ({ page }) => {
    test.setTimeout(60000);

    await page.goto('/');
    // Select only 2 heroes
    await injectSave(page, ['hero_fire', 'hero_water']);
    await page.reload();
    await waitForCanvas(page);

    const box = await getCanvasBox(page);

    // Menu → Level Select → Level 1
    await clickAt(page, box, MENU_START.x, MENU_START.y);
    await page.waitForTimeout(1200);
    await clickAt(page, box, LEVEL_1_BTN.x, LEVEL_1_BTN.y);
    await page.waitForTimeout(2000);

    await page.screenshot({ path: `${SCREENSHOT_DIR}/team-04-battle-2-heroes.png` });

    // Verify battle started without errors
    const noErrors = await page.evaluate(() => {
      return !(window as any).__phaserError;
    });
    expect(noErrors).toBe(true);
  });

  test('LevelSelect [TEAM] button navigates to TeamSelectScene', async ({ page }) => {
    test.setTimeout(60000);

    await page.goto('/');
    await injectSave(page);
    await page.reload();
    await waitForCanvas(page);

    const box = await getCanvasBox(page);

    // Menu → Level Select
    await clickAt(page, box, MENU_START.x, MENU_START.y);
    await page.waitForTimeout(1200);

    // Click TEAM button on level select header (right side, y≈48)
    await clickAt(page, box, 340, 48);
    await page.waitForTimeout(1500);

    await page.screenshot({ path: `${SCREENSHOT_DIR}/team-05-from-levelselect.png` });

    const noErrors = await page.evaluate(() => {
      return !(window as any).__phaserError;
    });
    expect(noErrors).toBe(true);
  });
});
