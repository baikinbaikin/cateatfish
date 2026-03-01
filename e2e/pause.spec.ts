import { test, expect, Page } from '@playwright/test';

const SCREENSHOT_DIR = './e2e-screenshots';

async function unlockAllLevels(page: Page) {
  await page.evaluate(() => {
    const save = {
      gold: 999,
      unlockedLevels: 99,
      levelStars: { 1: 3, 2: 3 },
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

async function getBattleScene(page: Page): Promise<any> {
  return page.evaluate(() => {
    const game = (window as any).phaserGame;
    if (!game) return null;
    return game.scene.getScene('BattleScene');
  });
}

async function getIsPaused(page: Page): Promise<boolean> {
  return page.evaluate(() => {
    const game = (window as any).phaserGame;
    if (!game) return false;
    const scene = game.scene.getScene('BattleScene') as any;
    if (!scene || !scene.scene.isActive()) return false;
    return scene?.isPaused ?? false;
  });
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

async function getChainTimerState(page: Page): Promise<string> {
  return page.evaluate(() => {
    const game = (window as any).phaserGame;
    if (!game) return 'NO_GAME';
    const scene = game.scene.getScene('BattleScene') as any;
    if (!scene?.chainTimer) return 'NO_TIMER';
    return scene.chainTimer.state;
  });
}

async function getChainTimerElapsed(page: Page): Promise<number> {
  return page.evaluate(() => {
    const game = (window as any).phaserGame;
    if (!game) return -1;
    const scene = game.scene.getScene('BattleScene') as any;
    if (!scene?.chainTimer) return -1;
    return scene.chainTimer.elapsed;
  });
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

const NAV_BATTLE = { x: 135, y: 590 };
const LEVEL_1_BTN = { x: 180, y: 124 };
const PAUSE_BTN = { x: 20, y: 10 };
const RESUME_BTN = { x: 180, y: 345 };   // center panel y + 25
const EXIT_BTN = { x: 180, y: 385 };     // center panel y + 65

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

test.describe('Pause Feature — E2E', () => {
  test('pause button opens overlay and sets isPaused', async ({ page }) => {
    test.setTimeout(60000);

    const box = await navigateToBattle(page);

    // Verify we are in PLAYER phase and not paused
    const phase = await getGamePhase(page);
    expect(phase).toBe('PLAYER');
    expect(await getIsPaused(page)).toBe(false);

    // Click pause button
    await clickAt(page, box, PAUSE_BTN.x, PAUSE_BTN.y);
    await page.waitForTimeout(300);

    await page.screenshot({ path: `${SCREENSHOT_DIR}/pause-01-overlay.png` });

    expect(await getIsPaused(page)).toBe(true);
  });

  test('RESUME button closes overlay and resumes game', async ({ page }) => {
    test.setTimeout(60000);

    const box = await navigateToBattle(page);

    // Pause
    await clickAt(page, box, PAUSE_BTN.x, PAUSE_BTN.y);
    await page.waitForTimeout(300);
    expect(await getIsPaused(page)).toBe(true);

    // Click RESUME
    await clickAt(page, box, RESUME_BTN.x, RESUME_BTN.y);
    await page.waitForTimeout(300);

    await page.screenshot({ path: `${SCREENSHOT_DIR}/pause-02-resumed.png` });

    expect(await getIsPaused(page)).toBe(false);
    expect(await getGamePhase(page)).toBe('PLAYER');
  });

  test('EXIT button returns to LevelSelectScene', async ({ page }) => {
    test.setTimeout(60000);

    const box = await navigateToBattle(page);

    // Pause
    await clickAt(page, box, PAUSE_BTN.x, PAUSE_BTN.y);
    await page.waitForTimeout(300);

    // Click EXIT
    await clickAt(page, box, EXIT_BTN.x, EXIT_BTN.y);
    await page.waitForTimeout(1000);

    await page.screenshot({ path: `${SCREENSHOT_DIR}/pause-03-exit.png` });

    // Should no longer have BattleScene active
    const sceneKey = await page.evaluate(() => {
      const game = (window as any).phaserGame;
      if (!game) return 'NO_GAME';
      const scene = game.scene.getScene('LevelSelectScene');
      return scene?.scene.isActive() ? 'LevelSelectScene' : 'OTHER';
    });
    expect(sceneKey).toBe('LevelSelectScene');
  });

  test('chain timer does not advance while paused', async ({ page }) => {
    test.setTimeout(60000);

    const box = await navigateToBattle(page);

    // Force-start the chain timer by making a match via evaluate
    await page.evaluate(() => {
      const game = (window as any).phaserGame;
      const scene = game?.scene.getScene('BattleScene') as any;
      if (scene?.chainTimer) {
        scene.chainTimer.reset();
        scene.chainTimer.start();
      }
    });
    await page.waitForTimeout(500);

    // Record elapsed
    const elapsedBefore = await getChainTimerElapsed(page);

    // Pause
    await clickAt(page, box, PAUSE_BTN.x, PAUSE_BTN.y);
    await page.waitForTimeout(300);
    expect(await getIsPaused(page)).toBe(true);
    expect(await getChainTimerState(page)).toBe('paused');

    // Wait 1 second while paused
    const elapsedAtPause = await getChainTimerElapsed(page);
    await page.waitForTimeout(1000);
    const elapsedAfterWait = await getChainTimerElapsed(page);

    // Timer should not have advanced
    expect(elapsedAfterWait).toBe(elapsedAtPause);

    await page.screenshot({ path: `${SCREENSHOT_DIR}/pause-04-timer-frozen.png` });
  });

  test('visibilitychange triggers auto-pause', async ({ page }) => {
    test.setTimeout(60000);

    await navigateToBattle(page);

    expect(await getIsPaused(page)).toBe(false);

    // Simulate visibilitychange → hidden
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { value: true, writable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await page.waitForTimeout(300);

    expect(await getIsPaused(page)).toBe(true);

    await page.screenshot({ path: `${SCREENSHOT_DIR}/pause-05-auto-pause.png` });
  });

  test('pendingPause defers pause until PLAYER phase', async ({ page }) => {
    test.setTimeout(60000);

    await navigateToBattle(page);

    // Set phase to RESOLVING and request pause
    const pendingResult = await page.evaluate(() => {
      const game = (window as any).phaserGame;
      const scene = game?.scene.getScene('BattleScene') as any;
      if (!scene) return 'NO_SCENE';

      scene.phase = 'RESOLVING';
      scene.requestPause();
      return {
        isPaused: scene.isPaused,
        pendingPause: scene.pendingPause,
      };
    });

    // Should NOT be paused yet, but pendingPause should be true
    expect(pendingResult.isPaused).toBe(false);
    expect(pendingResult.pendingPause).toBe(true);

    await page.screenshot({ path: `${SCREENSHOT_DIR}/pause-06-pending.png` });
  });
});
