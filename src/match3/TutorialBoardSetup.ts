import { Board } from './Board';
import { GemColor, GEM_COLOR_COUNT, BOARD_ROWS, BOARD_COLS } from '../constants';

/** Cells controlled by the tutorial — these must not be changed during cleanup. */
const TUTORIAL_CELLS: Array<[number, number, GemColor]> = [
  // Step 1 core
  [2, 3, GemColor.RED],
  [3, 2, GemColor.RED],
  [3, 3, GemColor.GREEN],
  [3, 4, GemColor.RED],
  // Step 1 guard
  [2, 2, GemColor.BLUE],
  [2, 4, GemColor.BLUE],
  [1, 3, GemColor.YELLOW],
  [4, 3, GemColor.YELLOW],
  [3, 1, GemColor.PURPLE],
  [3, 5, GemColor.PURPLE],
  // Step 3 core
  [5, 3, GemColor.BLUE],
  [5, 4, GemColor.GREEN],
  [5, 5, GemColor.BLUE],
  [5, 6, GemColor.BLUE],
  // Step 3 guard
  [5, 2, GemColor.YELLOW],
  [4, 4, GemColor.PURPLE],
  [6, 4, GemColor.PURPLE],
  [4, 5, GemColor.YELLOW],
  [6, 5, GemColor.YELLOW],
  [4, 6, GemColor.YELLOW],
  [6, 6, GemColor.YELLOW],
  [6, 3, GemColor.YELLOW],
];

/**
 * Inject tutorial colors into the board, then fix any accidental matches
 * created by the injection (by re-coloring non-tutorial cells).
 */
export function injectTutorialBoard(board: Board): void {
  const tutorialSet = new Set<string>();

  // Phase 1: inject tutorial cell colors
  for (const [row, col, color] of TUTORIAL_CELLS) {
    const tile = board.getTile(row, col);
    if (tile) tile.color = color;
    tutorialSet.add(`${row},${col}`);
  }

  // Phase 2: fix accidental matches
  let attempts = 0;
  while (attempts < 20) {
    const matches = board.findMatches();
    if (matches.length === 0) break;

    for (const group of matches) {
      // Find a non-tutorial tile in this match group to re-color
      const changeable = group.tiles.find((t) => !tutorialSet.has(`${t.row},${t.col}`));
      if (changeable) {
        // Pick a color that differs from all neighbors
        const forbidden = new Set<GemColor>();
        for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
          const nr = changeable.row + dr;
          const nc = changeable.col + dc;
          if (nr >= 0 && nr < BOARD_ROWS && nc >= 0 && nc < BOARD_COLS) {
            const neighbor = board.getTile(nr, nc);
            if (neighbor) forbidden.add(neighbor.color);
          }
        }
        // Also avoid same color as the match group
        forbidden.add(group.color);

        for (let c = 0; c < GEM_COLOR_COUNT; c++) {
          if (!forbidden.has(c as GemColor)) {
            changeable.color = c as GemColor;
            break;
          }
        }
      }
    }
    attempts++;
  }
}
