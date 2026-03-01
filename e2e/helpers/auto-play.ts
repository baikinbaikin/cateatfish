/**
 * E2E Auto-Play helpers — Greedy solver, logging, navigation, safety net.
 *
 * Used by full-playthrough.spec.ts to automatically play through all 12 levels.
 */
import { Page } from '@playwright/test';

// ── Constants ───────────────────────────────────────────────────────

const BOARD_ROWS = 7;
const BOARD_COLS = 7;

/** Color chars for board logging (maps GemColor enum → display) */
const COLOR_CHAR = ['R', 'B', 'G', 'Y', 'P', 'H'];

/** Navigation coordinates on MainCityScene bottom bar */
const NAV_BATTLE = { x: 135, y: 590 };

/** BattleResultScene "繼續" button position: (GAME_WIDTH/2, GAME_HEIGHT/2 + 60) */
const CONTINUE_BTN = { x: 180, y: 380 };

/** LevelSelectScene layout constants */
const LEVEL_SCROLL_TOP = 90;
const LEVEL_ITEM_HEIGHT = 68;

// ── Types ───────────────────────────────────────────────────────────

export interface TileInfo {
  color: number;
  row: number;
  col: number;
  matched: boolean;
  id: number;
  special?: string;
}

export interface ValidMove {
  fromRow: number;
  fromCol: number;
  toRow: number;
  toCol: number;
  matchCount: number;
  colors: number[];
}

export interface EnemyInfo {
  id: string;
  name: string;
  hp: number;
  maxHp: number;
  attack: number;
  countdown: number;
  isBoss: boolean;
  enraged: boolean;
}

export interface HeroInfo {
  id: string;
  name: string;
  hp: number;
  maxHp: number;
  attack: number;
  color: number;
}

export interface BattleState {
  phase: string;
  wave: number;
  totalWaves: number;
  diagonalMode: boolean;
  enemies: EnemyInfo[];
  heroes: HeroInfo[];
}

export interface LevelResult {
  levelId: number;
  success: boolean;
  rounds: number;
  totalMoves: number;
  elapsedSec: number;
  error?: string;
}

// ── BattleLogger ────────────────────────────────────────────────────

export class BattleLogger {
  private entries: string[] = [];
  private levelId = 0;

  setLevel(id: number): void {
    this.levelId = id;
  }

  log(category: string, message: string): void {
    const entry = `[L${String(this.levelId).padStart(2, '0')}][${category}] ${message}`;
    this.entries.push(entry);
    console.log(entry);
  }

  logBoard(grid: TileInfo[][]): void {
    const lines: string[] = [];
    for (let r = 0; r < BOARD_ROWS; r++) {
      const row: string[] = [];
      for (let c = 0; c < BOARD_COLS; c++) {
        const tile = grid[r]?.[c];
        if (!tile) { row.push('.'); continue; }
        const ch = tile.matched ? '·' : (COLOR_CHAR[tile.color] ?? '?');
        row.push(ch);
      }
      lines.push('  ' + row.join(' '));
    }
    this.log('BOARD', '\n' + lines.join('\n'));
  }

  logMove(move: ValidMove): void {
    const colorNames = move.colors.map(c => COLOR_CHAR[c] ?? '?').join(',');
    this.log('MOVE', `Swap (${move.fromRow},${move.fromCol})↔(${move.toRow},${move.toCol}) → ${move.matchCount} tiles [${colorNames}]`);
  }

  logEnemyState(enemies: EnemyInfo[]): void {
    if (enemies.length === 0) {
      this.log('STATE', 'Enemies: (none)');
      return;
    }
    const parts = enemies.map(e =>
      `${e.name} HP=${e.hp}/${e.maxHp} CD=${e.countdown}${e.isBoss ? ' [BOSS]' : ''}${e.enraged ? ' [RAGE]' : ''}`
    );
    this.log('STATE', `Enemies: ${parts.join(', ')}`);
  }

  logHeroState(heroes: HeroInfo[]): void {
    const parts = heroes.map(h =>
      `${h.name} HP=${h.hp}/${h.maxHp} ATK=${h.attack}`
    );
    this.log('STATE', `Heroes: ${parts.join(', ')}`);
  }

  logLevelComplete(result: LevelResult): void {
    const status = result.success ? 'SUCCESS' : 'FAIL';
    this.log('COMPLETE', `Level ${result.levelId}: ${status} | ${result.rounds} rounds, ${result.totalMoves} moves, ${result.elapsedSec.toFixed(1)}s${result.error ? ` | ERROR: ${result.error}` : ''}`);
  }

  logError(context: string, error: string): void {
    this.log('ERROR', `[${context}] ${error}`);
  }

  getEntries(): string[] {
    return [...this.entries];
  }

  dumpToConsole(): void {
    for (const entry of this.entries) {
      console.log(entry);
    }
  }
}

// ── Game Introspection ──────────────────────────────────────────────

/** Get the key of the currently active Phaser scene */
export async function getActiveSceneKey(page: Page): Promise<string> {
  return page.evaluate(() => {
    const game = (window as any).phaserGame;
    if (!game) return 'NO_GAME';
    const scenes = game.scene.getScenes(true);
    return scenes.length > 0 ? scenes[0].scene.key : 'NONE';
  });
}

/** Poll until the expected scene becomes active */
export async function waitForScene(page: Page, sceneKey: string, timeoutMs: number): Promise<boolean> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const key = await getActiveSceneKey(page);
    if (key === sceneKey) return true;
    await page.waitForTimeout(300);
  }
  return false;
}

/** Get BattleScene.phase */
export async function getGamePhase(page: Page): Promise<string> {
  return page.evaluate(() => {
    const game = (window as any).phaserGame;
    if (!game) return 'NO_GAME';
    const scene = game.scene.getScene('BattleScene') as any;
    if (!scene || !scene.scene.isActive()) return 'NO_SCENE';
    return scene.phase ?? 'UNKNOWN';
  });
}

/** Poll until phase matches one of the targets */
export async function waitForPhase(page: Page, targets: string[], timeoutMs: number): Promise<string> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const phase = await getGamePhase(page);
    if (targets.includes(phase)) return phase;
    // Also check if we've left BattleScene entirely
    const sceneKey = await getActiveSceneKey(page);
    if (sceneKey !== 'BattleScene') return `SCENE:${sceneKey}`;
    await page.waitForTimeout(300);
  }
  return await getGamePhase(page);
}

/** Get the full battle state in one round-trip */
export async function getBattleState(page: Page): Promise<BattleState | null> {
  return page.evaluate(() => {
    const game = (window as any).phaserGame;
    if (!game) return null;
    const scene = game.scene.getScene('BattleScene') as any;
    if (!scene?.battleManager) return null;

    return {
      phase: scene.phase ?? 'UNKNOWN',
      wave: scene.battleManager.currentWave ?? 0,
      totalWaves: scene.battleManager.totalWaves ?? 1,
      diagonalMode: scene.diagonalMode ?? false,
      enemies: (scene.battleManager.enemies ?? []).map((e: any) => ({
        id: e.id,
        name: e.name,
        hp: e.hp,
        maxHp: e.maxHp,
        attack: e.attack,
        countdown: e.countdown,
        isBoss: e.isBoss ?? false,
        enraged: e.enraged ?? false,
      })),
      heroes: (scene.battleManager.heroes ?? []).map((h: any) => ({
        id: h.id,
        name: h.name,
        hp: h.hp,
        maxHp: h.maxHp,
        attack: h.attack,
        color: h.color,
      })),
    };
  });
}

/** Get the 7x7 board grid */
export async function getBoardGrid(page: Page): Promise<TileInfo[][] | null> {
  return page.evaluate(() => {
    const game = (window as any).phaserGame;
    if (!game) return null;
    const scene = game.scene.getScene('BattleScene') as any;
    if (!scene?.board) return null;

    const grid = scene.board.getGrid();
    const result: any[][] = [];
    for (let r = 0; r < 7; r++) {
      result[r] = [];
      for (let c = 0; c < 7; c++) {
        const t = grid[r]?.[c];
        if (!t) { result[r][c] = null; continue; }
        result[r][c] = {
          color: t.color,
          row: t.row,
          col: t.col,
          matched: t.matched,
          id: t.id,
          special: t.special,
        };
      }
    }
    return result;
  });
}

// ── Greedy Solver ───────────────────────────────────────────────────

/**
 * Find the best swap on the board using a greedy approach.
 * Runs entirely inside the browser to avoid serialization overhead.
 * Mirrors Board.wouldMatch() pattern: temporary swap → findMatches → restore.
 */
export async function findBestMove(page: Page): Promise<ValidMove | null> {
  return page.evaluate(() => {
    const game = (window as any).phaserGame;
    if (!game) return null;
    const scene = game.scene.getScene('BattleScene') as any;
    if (!scene?.board || scene.phase !== 'PLAYER') return null;

    const board = scene.board;
    const grid = board.getGrid();
    const diag = scene.diagonalMode ?? false;
    const ROWS = 7, COLS = 7;

    // Directions to try: right, down (+ diagonals if enabled)
    const dirs: [number, number][] = [[0, 1], [1, 0]];
    if (diag) { dirs.push([1, 1], [1, -1]); }

    // Hero colors for priority scoring
    const heroColors = new Set(
      (scene.battleManager?.heroes ?? [])
        .filter((h: any) => h.hp > 0)
        .map((h: any) => h.color)
    );

    let bestMove: any = null;
    let bestScore = -1;

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const tileA = grid[r]?.[c];
        if (!tileA || tileA.matched) continue;

        for (const [dr, dc] of dirs) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS) continue;

          const tileB = grid[nr]?.[nc];
          if (!tileB || tileB.matched) continue;

          // Temporarily swap
          const origAR = tileA.row, origAC = tileA.col;
          const origBR = tileB.row, origBC = tileB.col;
          grid[r][c] = tileB;
          grid[nr][nc] = tileA;
          tileA.row = origBR; tileA.col = origBC;
          tileB.row = origAR; tileB.col = origAC;

          // Detect matches
          const matches = board.findMatches();
          let totalTiles = 0;
          let heroColorCount = 0;
          const matchColors: number[] = [];

          for (const m of matches) {
            totalTiles += m.tiles.length;
            matchColors.push(m.color);
            if (heroColors.has(m.color)) heroColorCount += m.tiles.length;
          }

          // Restore swap
          grid[tileA.row][tileA.col] = tileB;
          grid[tileB.row][tileB.col] = tileA;
          tileA.row = origAR; tileA.col = origAC;
          tileB.row = origBR; tileB.col = origBC;

          if (totalTiles === 0) continue;

          // Score: primary = total tiles, secondary = hero-color tiles
          const score = totalTiles * 100 + heroColorCount * 10;
          if (score > bestScore) {
            bestScore = score;
            bestMove = {
              fromRow: r,
              fromCol: c,
              toRow: nr,
              toCol: nc,
              matchCount: totalTiles,
              colors: [...new Set(matchColors)],
            };
          }
        }
      }
    }

    return bestMove;
  });
}

// ── Move Execution ──────────────────────────────────────────────────

/** Execute a swap via scene.trySwap() — triggers the full game flow */
export async function executeSwap(page: Page, move: ValidMove): Promise<string> {
  return page.evaluate(({ fromRow, fromCol, toRow, toCol }) => {
    const game = (window as any).phaserGame;
    if (!game) return 'NO_GAME';
    const scene = game.scene.getScene('BattleScene') as any;
    if (!scene?.board) return 'NO_SCENE';
    if (scene.phase !== 'PLAYER') return 'NOT_PLAYER';

    const tileA = scene.board.getTile(fromRow, fromCol);
    const tileB = scene.board.getTile(toRow, toCol);
    if (!tileA || !tileB) return 'NO_TILES';

    scene.trySwap(tileA, tileB);
    return 'OK';
  }, { fromRow: move.fromRow, fromCol: move.fromCol, toRow: move.toRow, toCol: move.toCol });
}

/**
 * Wait for a round to complete after a swap:
 * chain timer → RESOLVING → ENEMY → back to PLAYER or scene change.
 * chainWaitMs should match the chain timer duration set by speedUpChainTimer.
 */
export async function waitForRoundComplete(page: Page, chainWaitMs: number = 1000, timeoutMs: number = 15000): Promise<string> {
  // Wait for chain timer to expire + buffer
  await page.waitForTimeout(chainWaitMs);

  // Then poll for PLAYER phase or scene change
  return waitForPhase(page, ['PLAYER'], timeoutMs);
}

// ── Speed Up ────────────────────────────────────────────────────────

/** Shorten chain timer duration to speed up test (default 5000ms → 500ms) */
export async function speedUpChainTimer(page: Page, durationMs: number = 500): Promise<void> {
  await page.evaluate((ms: number) => {
    const game = (window as any).phaserGame;
    if (!game) return;
    const scene = game.scene.getScene('BattleScene') as any;
    if (!scene?.chainTimer) return;
    (scene.chainTimer as any)._duration = ms;
  }, durationMs);
}

// ── Safety Net ──────────────────────────────────────────────────────

/** Set all current enemies to 1 HP */
export async function weakenEnemies(page: Page): Promise<void> {
  await page.evaluate(() => {
    const game = (window as any).phaserGame;
    if (!game) return;
    const scene = game.scene.getScene('BattleScene') as any;
    if (!scene?.battleManager) return;
    for (const enemy of scene.battleManager.enemies) {
      if (enemy.hp > 1) enemy.hp = 1;
    }
  });
}

/** Heal all heroes to maxHp */
export async function boostHeroes(page: Page): Promise<void> {
  await page.evaluate(() => {
    const game = (window as any).phaserGame;
    if (!game) return;
    const scene = game.scene.getScene('BattleScene') as any;
    if (!scene?.battleManager) return;
    for (const hero of scene.battleManager.heroes) {
      hero.hp = hero.maxHp;
    }
  });
}

// ── Navigation ──────────────────────────────────────────────────────

/** Wait for canvas to be rendered and boot scene to finish */
export async function waitForCanvas(page: Page): Promise<void> {
  await page.waitForSelector('canvas', { timeout: 10000 });
  await page.waitForTimeout(2500); // BootScene fadeIn + transitions
}

/** Inject a save state with all heroes at Lv.10, all levels unlocked */
export async function injectFullSave(page: Page): Promise<void> {
  await page.evaluate(() => {
    const save = {
      gold: 99999,
      unlockedLevels: 99,
      levelStars: {},
      heroIds: [
        'hero_fire', 'hero_water', 'hero_nature', 'hero_yellow',
        'hero_purple', 'hero_heart', 'hero_fire2', 'hero_blue2',
      ],
      selectedPartyIds: ['hero_fire', 'hero_water', 'hero_nature'],
      heroInstances: {
        hero_fire:   { heroId: 'hero_fire',   level: 10, exp: 0 },
        hero_water:  { heroId: 'hero_water',  level: 10, exp: 0 },
        hero_nature: { heroId: 'hero_nature', level: 10, exp: 0 },
      },
      version: '0.13.0',
      musicVolume: 0,
      sfxVolume: 0,
    };
    localStorage.setItem('matchland_save', JSON.stringify(save));
  });
}

/** Get canvas bounding box for click positioning */
async function getCanvasBox(page: Page): Promise<{ x: number; y: number; width: number; height: number }> {
  const box = await page.locator('canvas').boundingBox();
  if (!box) throw new Error('Canvas bounding box not found');
  return box;
}

/** Click at game coordinates relative to canvas */
async function clickAt(page: Page, gx: number, gy: number): Promise<void> {
  const box = await getCanvasBox(page);
  await page.mouse.click(box.x + gx, box.y + gy);
}

/** Navigate from MainCityScene to LevelSelectScene */
export async function navigateToLevelSelect(page: Page): Promise<void> {
  const currentScene = await getActiveSceneKey(page);
  if (currentScene === 'LevelSelectScene') return;

  if (currentScene !== 'MainCityScene') {
    // Force navigate to MainCityScene first
    await page.evaluate(() => {
      const game = (window as any).phaserGame;
      const scenes = game?.scene?.getScenes(true) ?? [];
      if (scenes.length > 0) scenes[0].scene.start('MainCityScene');
    });
    await waitForScene(page, 'MainCityScene', 5000);
    await page.waitForTimeout(800);
  }

  // Click "冒險" nav button
  await clickAt(page, NAV_BATTLE.x, NAV_BATTLE.y);
  await waitForScene(page, 'LevelSelectScene', 5000);
  await page.waitForTimeout(500);
}

/** Select a level and enter BattleScene */
export async function selectLevel(page: Page, levelId: number): Promise<void> {
  // For levels 1-6, click directly. For 7+, use programmatic navigation.
  const itemIndex = levelId - 1;
  const itemCenterY = LEVEL_SCROLL_TOP + itemIndex * LEVEL_ITEM_HEIGHT + LEVEL_ITEM_HEIGHT / 2;

  if (itemCenterY <= 520) {
    // Directly clickable (within visible scroll area)
    await clickAt(page, 180, itemCenterY);
  } else {
    // Programmatic navigation for off-screen levels
    await page.evaluate((lid: number) => {
      const game = (window as any).phaserGame;
      const scenes = game?.scene?.getScenes(true) ?? [];
      if (scenes.length > 0) {
        scenes[0].scene.start('BattleScene', { levelId: lid });
      }
    }, levelId);
  }

  await page.waitForTimeout(1500); // Scene transition + fadeIn
}

/** Handle BattleResultScene: determine victory, click continue, return to MainCity */
export async function handleBattleResult(page: Page): Promise<{ victory: boolean }> {
  // Wait for BattleResultScene to appear
  const appeared = await waitForScene(page, 'BattleResultScene', 8000);
  if (!appeared) {
    // If not BattleResultScene, check where we are
    const scene = await getActiveSceneKey(page);
    return { victory: scene === 'MainCityScene' };
  }

  // Read victory flag
  const victory = await page.evaluate(() => {
    const game = (window as any).phaserGame;
    const scene = game?.scene?.getScene('BattleResultScene') as any;
    return scene?.victory ?? false;
  });

  // Wait for continue button to become visible (800ms delay + 300ms tween)
  await page.waitForTimeout(1500);

  // Click continue
  await clickAt(page, CONTINUE_BTN.x, CONTINUE_BTN.y);
  await waitForScene(page, 'MainCityScene', 5000);
  await page.waitForTimeout(500);

  return { victory };
}

/** Force recover to MainCityScene after an error */
export async function recoverToMainCity(page: Page): Promise<void> {
  try {
    await page.evaluate(() => {
      const game = (window as any).phaserGame;
      const scenes = game?.scene?.getScenes(true) ?? [];
      if (scenes.length > 0) scenes[0].scene.start('MainCityScene');
    });
    const ok = await waitForScene(page, 'MainCityScene', 5000);
    if (ok) return;
  } catch { /* fall through to reload */ }

  // Last resort: full reload
  await page.goto('/');
  await injectFullSave(page);
  await page.reload();
  await waitForCanvas(page);
}

/** Take a screenshot with playthrough- prefix */
export async function takeScreenshot(page: Page, name: string): Promise<void> {
  await page.screenshot({ path: `./e2e-screenshots/playthrough-${name}.png` });
}
