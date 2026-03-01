/**
 * Full Playthrough E2E Test — Automatically plays through all 12 levels.
 *
 * Uses a greedy solver bot to find and execute valid moves on the match-3 board.
 * Safety nets (enemy weakening, hero healing) ensure completion.
 * Comprehensive logging captures board state, moves, and battle state for debugging.
 *
 * Run: npx playwright test --project=playthrough
 */
import { test, expect } from '@playwright/test';
import {
  BattleLogger,
  LevelResult,
  injectFullSave,
  waitForCanvas,
  navigateToLevelSelect,
  selectLevel,
  handleBattleResult,
  recoverToMainCity,
  takeScreenshot,
  getActiveSceneKey,
  waitForPhase,
  getBattleState,
  getBoardGrid,
  findBestMove,
  executeSwap,
  waitForRoundComplete,
  speedUpChainTimer,
  weakenEnemies,
  boostHeroes,
} from './helpers/auto-play';

const TOTAL_LEVELS = 12;
const MAX_ROUNDS_PER_LEVEL = 25;
const WEAKEN_AFTER_ROUNDS = 15;
const BOOST_HEROES_INTERVAL = 10;

test.describe('Full Playthrough — 12 Levels', () => {
  test('auto-play through levels 1-12', async ({ page }) => {
    test.setTimeout(900_000); // 15 minutes total

    const logger = new BattleLogger();
    const results: LevelResult[] = [];

    // ── Setup: inject save with max-level heroes ──
    await page.goto('/');
    await injectFullSave(page);
    await page.reload();
    await waitForCanvas(page);

    logger.log('INIT', 'Game loaded, save injected');

    // ── Loop through all 12 levels ──
    for (let levelId = 1; levelId <= TOTAL_LEVELS; levelId++) {
      const levelStart = Date.now();
      logger.setLevel(levelId);
      logger.log('NAV', `Starting level ${levelId}`);

      const result: LevelResult = {
        levelId,
        success: false,
        rounds: 0,
        totalMoves: 0,
        elapsedSec: 0,
      };

      try {
        // Navigate: MainCity → LevelSelect → select level
        await navigateToLevelSelect(page);
        await selectLevel(page, levelId);

        // Wait for BattleScene PLAYER phase
        const battleReady = await waitForPhase(page, ['PLAYER'], 15000);
        if (battleReady !== 'PLAYER') {
          throw new Error(`Failed to enter battle for level ${levelId}, phase=${battleReady}`);
        }

        // Speed up chain timer: 5000ms → 500ms (10x faster rounds)
        await speedUpChainTimer(page, 500);

        await takeScreenshot(page, `L${String(levelId).padStart(2, '0')}-start`);

        // Log initial state
        const initState = await getBattleState(page);
        if (initState) {
          logger.logHeroState(initState.heroes);
          logger.logEnemyState(initState.enemies);
          logger.log('WAVE', `Wave ${initState.wave + 1}/${initState.totalWaves}${initState.diagonalMode ? ' [DIAGONAL]' : ''}`);
        }

        // ── Auto-play loop ──
        let roundCount = 0;
        let battleDone = false;

        while (!battleDone && roundCount < MAX_ROUNDS_PER_LEVEL) {
          roundCount++;
          logger.log('ROUND', `Round ${roundCount} starting`);

          // Safety net: weaken enemies if taking too long
          if (roundCount >= WEAKEN_AFTER_ROUNDS) {
            logger.log('SAFETY', 'Weakening enemies (round limit approaching)');
            await weakenEnemies(page);
          }

          // Safety net: heal heroes periodically
          if (roundCount % BOOST_HEROES_INTERVAL === 0) {
            logger.log('SAFETY', 'Healing heroes to max HP');
            await boostHeroes(page);
          }

          // Log board state before move
          const grid = await getBoardGrid(page);
          if (grid) logger.logBoard(grid);

          // Find best move via greedy solver
          const move = await findBestMove(page);
          if (!move) {
            logger.log('WARN', 'No valid move found — waiting for board shuffle...');
            await page.waitForTimeout(1500);

            // Check if we're still in battle
            const sceneKey = await getActiveSceneKey(page);
            if (sceneKey !== 'BattleScene') {
              logger.log('NAV', `Left BattleScene during shuffle wait (scene=${sceneKey})`);
              battleDone = true;
            }
            continue;
          }

          // Execute swap
          logger.logMove(move);
          const swapResult = await executeSwap(page, move);
          if (swapResult !== 'OK') {
            logger.logError('SWAP', `Swap failed: ${swapResult}`);
            await page.waitForTimeout(500);
            continue;
          }

          result.totalMoves++;

          // Wait for full round: chain timer (500ms) → resolve → enemy → back to PLAYER
          const roundResult = await waitForRoundComplete(page);
          logger.log('ROUND', `Round ${roundCount} ended, result=${roundResult}`);

          // Log post-round state
          const postState = await getBattleState(page);
          if (postState) {
            logger.logHeroState(postState.heroes);
            logger.logEnemyState(postState.enemies);
            logger.log('WAVE', `Wave ${postState.wave + 1}/${postState.totalWaves}`);
          }

          // Check if battle ended (scene changed)
          const sceneKey = await getActiveSceneKey(page);
          if (sceneKey !== 'BattleScene') {
            logger.log('NAV', `Battle ended, now in ${sceneKey}`);
            battleDone = true;
          }
        }

        result.rounds = roundCount;

        if (!battleDone) {
          logger.log('WARN', `Reached max rounds (${MAX_ROUNDS_PER_LEVEL}) without completing level`);
        }

        // Take screenshot of result
        await takeScreenshot(page, `L${String(levelId).padStart(2, '0')}-result`);

        // Handle result screen
        const battleResult = await handleBattleResult(page);
        result.success = battleResult.victory;

        if (!result.success) {
          logger.logError('RESULT', `Level ${levelId} was not won`);
        }
      } catch (err) {
        result.error = String(err);
        logger.logError('LEVEL', String(err));
        await takeScreenshot(page, `L${String(levelId).padStart(2, '0')}-error`);

        // Try to recover to MainCityScene for next level
        await recoverToMainCity(page);
      }

      result.elapsedSec = (Date.now() - levelStart) / 1000;
      logger.logLevelComplete(result);
      results.push(result);
    }

    // ── Summary ──
    console.log('\n========================================');
    console.log('  PLAYTHROUGH SUMMARY');
    console.log('========================================');
    const passed = results.filter(r => r.success).length;
    for (const r of results) {
      const icon = r.success ? 'PASS' : 'FAIL';
      console.log(
        `  Level ${String(r.levelId).padStart(2, ' ')}: ${icon}` +
        ` | ${r.rounds} rounds, ${r.totalMoves} moves, ${r.elapsedSec.toFixed(1)}s` +
        (r.error ? ` | ERROR: ${r.error}` : '')
      );
    }
    console.log(`\n  Total: ${passed}/${TOTAL_LEVELS} levels passed`);
    console.log('========================================\n');

    // ── Full log dump ──
    console.log('=== FULL BATTLE LOG ===');
    logger.dumpToConsole();
    console.log('=== END OF LOG ===\n');

    // ── Assertions ──
    for (const r of results) {
      expect(r.success, `Level ${r.levelId} should be won`).toBe(true);
    }
  });
});
