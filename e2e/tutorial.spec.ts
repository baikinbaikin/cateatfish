import { test, expect, Page } from '@playwright/test';

const SCREENSHOT_DIR = './e2e-screenshots';

function makeSave(overrides: Record<string, unknown> = {}) {
  return {
    gold: 999,
    unlockedLevels: 99,
    levelStars: { 1: 3, 2: 3 },
    heroIds: ['hero_fire', 'hero_water', 'hero_nature'],
    selectedPartyIds: ['hero_fire', 'hero_water', 'hero_nature'],
    heroInstances: {},
    version: '0.13.0',
    musicVolume: 0,
    sfxVolume: 0,
    tutorialCompleted: false,
    ...overrides,
  };
}

async function injectSave(page: Page, overrides: Record<string, unknown> = {}) {
  await page.evaluate((save) => {
    localStorage.setItem('matchland_save', JSON.stringify(save));
  }, makeSave(overrides));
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

async function getTutorialState(page: Page) {
  return page.evaluate(() => {
    const game = (window as any).phaserGame;
    if (!game) return null;
    const scene = game.scene.getScene('BattleScene') as any;
    if (!scene || !scene.scene.isActive()) return null;
    return {
      tutorialActive: scene.tutorialActive ?? false,
      tutorialStep: scene.tutorialStep ?? null,
    };
  });
}

const NAV_BATTLE = { x: 135, y: 590 };
const LEVEL_1_BTN = { x: 180, y: 124 };

// Board tile screen positions:
// tile(row,col) center = (40 + col*40 + 20, 310 + row*40 + 20)
const TILE_2_3 = { x: 180, y: 410 };  // row 2, col 3
const TILE_3_3 = { x: 180, y: 450 };  // row 3, col 3
const TILE_5_3 = { x: 180, y: 530 };  // row 5, col 3
const TILE_5_4 = { x: 220, y: 530 };  // row 5, col 4
const SKIP_BTN = { x: 345, y: 55 };   // "[ 跳過 ]" button area

async function navigateToBattle(page: Page, saveOverrides: Record<string, unknown> = {}) {
  await page.goto('/');
  await injectSave(page, saveOverrides);
  await page.reload();
  await waitForCanvas(page);
  const box = await getCanvasBox(page);
  await clickAt(page, box, NAV_BATTLE.x, NAV_BATTLE.y);
  await page.waitForTimeout(2000);
  await clickAt(page, box, LEVEL_1_BTN.x, LEVEL_1_BTN.y);
  await page.waitForTimeout(1500);
  const ready = await waitForBattleReady(page, 20000);
  expect(ready).toBe(true);
  return box;
}

test.describe('Tutorial System — E2E', () => {
  test('triggers tutorial on first Level 1 play', async ({ page }) => {
    test.setTimeout(60000);

    const box = await navigateToBattle(page, { tutorialCompleted: false });
    // Wait for tutorial to initialize
    await page.waitForTimeout(800);

    const state = await getTutorialState(page);
    expect(state?.tutorialActive).toBe(true);
    expect(state?.tutorialStep).toBe(1);

    await page.screenshot({ path: `${SCREENSHOT_DIR}/tutorial-01-step1.png` });
  });

  test('does not trigger tutorial when already completed', async ({ page }) => {
    test.setTimeout(60000);

    const box = await navigateToBattle(page, { tutorialCompleted: true });
    await page.waitForTimeout(800);

    const state = await getTutorialState(page);
    expect(state?.tutorialActive).toBe(false);

    await page.screenshot({ path: `${SCREENSHOT_DIR}/tutorial-02-skipped.png` });
  });

  test('skip button ends tutorial and saves state', async ({ page }) => {
    test.setTimeout(60000);

    const box = await navigateToBattle(page, { tutorialCompleted: false });
    await page.waitForTimeout(800);

    // Verify tutorial is active
    let state = await getTutorialState(page);
    expect(state?.tutorialActive).toBe(true);

    // Click skip button
    await clickAt(page, box, SKIP_BTN.x, SKIP_BTN.y);
    await page.waitForTimeout(500);

    // Verify tutorial ended
    state = await getTutorialState(page);
    expect(state?.tutorialActive).toBe(false);

    // Verify save has tutorialCompleted = true
    const saved = await page.evaluate(() => {
      const raw = localStorage.getItem('matchland_save');
      return raw ? JSON.parse(raw) : null;
    });
    expect(saved?.tutorialCompleted).toBe(true);

    await page.screenshot({ path: `${SCREENSHOT_DIR}/tutorial-03-skip.png` });
  });

  test('full 3-step tutorial flow', async ({ page }) => {
    test.setTimeout(60000);

    const box = await navigateToBattle(page, { tutorialCompleted: false });
    await page.waitForTimeout(800);

    // Step 1: verify active, step = 1
    let state = await getTutorialState(page);
    expect(state?.tutorialActive).toBe(true);
    expect(state?.tutorialStep).toBe(1);

    // Step 1: swap (2,3) ↔ (3,3) — click first tile, then second
    await clickAt(page, box, TILE_2_3.x, TILE_2_3.y);
    await page.waitForTimeout(300);
    await clickAt(page, box, TILE_3_3.x, TILE_3_3.y);
    await page.waitForTimeout(1500); // wait for match animation + 800ms delay

    // Step 2: verify step = 2
    state = await getTutorialState(page);
    expect(state?.tutorialActive).toBe(true);
    expect(state?.tutorialStep).toBe(2);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/tutorial-04-step2.png` });

    // Step 2: click anywhere to continue
    await clickAt(page, box, GAME_WIDTH / 2, GAME_HEIGHT / 2);
    await page.waitForTimeout(500);

    // Step 3: verify step = 3
    state = await getTutorialState(page);
    expect(state?.tutorialActive).toBe(true);
    expect(state?.tutorialStep).toBe(3);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/tutorial-05-step3.png` });

    // Step 3: swap (5,3) ↔ (5,4) — click first tile, then second
    await clickAt(page, box, TILE_5_3.x, TILE_5_3.y);
    await page.waitForTimeout(300);
    await clickAt(page, box, TILE_5_4.x, TILE_5_4.y);
    await page.waitForTimeout(1500); // wait for match + 500ms delay

    // Verify tutorial ended
    state = await getTutorialState(page);
    expect(state?.tutorialActive).toBe(false);

    // Verify save
    const saved = await page.evaluate(() => {
      const raw = localStorage.getItem('matchland_save');
      return raw ? JSON.parse(raw) : null;
    });
    expect(saved?.tutorialCompleted).toBe(true);

    await page.screenshot({ path: `${SCREENSHOT_DIR}/tutorial-06-complete.png` });
  });
});

const GAME_WIDTH = 360;
const GAME_HEIGHT = 640;
