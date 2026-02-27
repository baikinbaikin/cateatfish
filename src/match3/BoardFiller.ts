import { TileData, createTile } from './Tile';
import { BOARD_COLS, BOARD_ROWS, GEM_COLOR_COUNT, GemColor } from '../constants';
import { randomInt } from '../utils/MathUtils';

export interface DropMove {
  tile: TileData;
  fromRow: number;
  toRow: number;
}

export interface FillResult {
  drops: DropMove[];
  newTiles: TileData[];
}

/** Remove matched tiles from grid (set to null). Returns removed tiles. */
export function removeMatched(grid: (TileData | null)[][]): TileData[] {
  const removed: TileData[] = [];
  for (let r = 0; r < BOARD_ROWS; r++) {
    for (let c = 0; c < BOARD_COLS; c++) {
      const tile = grid[r][c];
      if (tile && tile.matched) {
        removed.push(tile);
        grid[r][c] = null;
      }
    }
  }
  return removed;
}

/** Apply gravity: tiles drop down to fill empty spaces. */
export function applyGravity(grid: (TileData | null)[][]): DropMove[] {
  const drops: DropMove[] = [];

  for (let c = 0; c < BOARD_COLS; c++) {
    let writeRow = BOARD_ROWS - 1;

    for (let r = BOARD_ROWS - 1; r >= 0; r--) {
      const tile = grid[r][c];
      if (tile) {
        if (r !== writeRow) {
          drops.push({ tile, fromRow: r, toRow: writeRow });
          grid[writeRow][c] = tile;
          grid[r][c] = null;
          tile.row = writeRow;
        }
        writeRow--;
      }
    }
  }

  return drops;
}

/** Fill empty spaces at the top with new random tiles. */
export function fillEmpty(
  grid: (TileData | null)[][],
  randomColor?: () => GemColor,
): TileData[] {
  const newTiles: TileData[] = [];
  const getColor = randomColor ?? (() => randomInt(0, GEM_COLOR_COUNT - 1) as GemColor);

  for (let c = 0; c < BOARD_COLS; c++) {
    for (let r = 0; r < BOARD_ROWS; r++) {
      if (!grid[r][c]) {
        const tile = createTile(getColor(), r, c);
        grid[r][c] = tile;
        newTiles.push(tile);
      }
    }
  }

  return newTiles;
}

/** Full fill cycle: remove matched → gravity → fill empty */
export function resolveFill(
  grid: (TileData | null)[][],
  randomColor?: () => GemColor,
): FillResult {
  removeMatched(grid);
  const drops = applyGravity(grid);
  const newTiles = fillEmpty(grid, randomColor);
  return { drops, newTiles };
}
