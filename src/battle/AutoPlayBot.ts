/**
 * AutoPlayBot — Greedy solver for in-game auto-play.
 *
 * Ported from e2e/helpers/auto-play.ts findBestMove().
 * Pure game logic — zero Playwright / E2E dependency.
 * Operates directly on a Board instance.
 */

import { Board } from '../match3/Board';
import { BOARD_ROWS, BOARD_COLS } from '../constants';

export interface AutoPlayMove {
  fromRow: number;
  fromCol: number;
  toRow: number;
  toCol: number;
  matchCount: number;
  colors: number[];
}

/**
 * Find the best swap on the board using a greedy approach.
 * Mirrors Board.wouldMatch() pattern: temporary swap → findMatches → restore.
 *
 * @param board       The Board instance to analyse
 * @param diagonalMode Whether diagonal swaps are allowed (adds 2 extra directions)
 * @param heroColors  Set of GemColor values for alive heroes (used for priority scoring)
 * @returns The best move found, or null if no valid move exists
 */
export function findBestMove(
  board: Board,
  diagonalMode: boolean,
  heroColors: Set<number>,
): AutoPlayMove | null {
  const grid = board.getGrid();

  // Directions to try: right, down (+ diagonals if enabled)
  const dirs: [number, number][] = [[0, 1], [1, 0]];
  if (diagonalMode) {
    dirs.push([1, 1], [1, -1]);
  }

  let bestMove: AutoPlayMove | null = null;
  let bestScore = -1;

  for (let r = 0; r < BOARD_ROWS; r++) {
    for (let c = 0; c < BOARD_COLS; c++) {
      const tileA = grid[r]?.[c];
      if (!tileA || tileA.matched) continue;

      for (const [dr, dc] of dirs) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr < 0 || nr >= BOARD_ROWS || nc < 0 || nc >= BOARD_COLS) continue;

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
}
