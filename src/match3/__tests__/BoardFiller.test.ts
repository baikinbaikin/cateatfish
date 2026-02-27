import { describe, it, expect, beforeEach } from 'vitest';
import { removeMatched, applyGravity, fillEmpty } from '../BoardFiller';
import { createTile, resetTileIdCounter, TileData } from '../Tile';
import { GemColor, BOARD_ROWS, BOARD_COLS } from '../../constants';

function makeEmptyGrid(): (TileData | null)[][] {
  const grid: (TileData | null)[][] = [];
  for (let r = 0; r < BOARD_ROWS; r++) {
    grid[r] = new Array(BOARD_COLS).fill(null);
  }
  return grid;
}

describe('BoardFiller', () => {
  beforeEach(() => {
    resetTileIdCounter();
  });

  describe('removeMatched', () => {
    it('should remove matched tiles', () => {
      const grid = makeEmptyGrid();
      const t1 = createTile(GemColor.RED, 0, 0);
      t1.matched = true;
      grid[0][0] = t1;
      const t2 = createTile(GemColor.BLUE, 0, 1);
      grid[0][1] = t2;

      const removed = removeMatched(grid);
      expect(removed.length).toBe(1);
      expect(removed[0]).toBe(t1);
      expect(grid[0][0]).toBeNull();
      expect(grid[0][1]).toBe(t2);
    });
  });

  describe('applyGravity', () => {
    it('should drop tiles down to fill gaps', () => {
      const grid = makeEmptyGrid();
      // Column 0: tile at row 0, empty at row 1, tile at row 2
      grid[0][0] = createTile(GemColor.RED, 0, 0);
      // row 1 is null
      grid[2][0] = createTile(GemColor.BLUE, 2, 0);

      applyGravity(grid);

      // After gravity: row 0 tile should drop to bottom
      // Row 2 already at bottom of its "stack"... let me reconsider
      // Actually with only rows 0 and 2 filled (rows 1,3,4,5,6 empty):
      // Tiles should settle at the bottom (rows 5 and 6)
      expect(grid[6][0]!.color).toBe(GemColor.BLUE);
      expect(grid[5][0]!.color).toBe(GemColor.RED);
      expect(grid[0][0]).toBeNull();
      expect(grid[2][0]).toBeNull();
    });
  });

  describe('fillEmpty', () => {
    it('should fill all empty cells with new tiles', () => {
      const grid = makeEmptyGrid();
      let colorIdx = 0;
      const colors: GemColor[] = [GemColor.RED, GemColor.BLUE, GemColor.GREEN];

      const newTiles = fillEmpty(grid, () => colors[colorIdx++ % colors.length]);

      // All 49 cells should be filled
      expect(newTiles.length).toBe(BOARD_ROWS * BOARD_COLS);
      for (let r = 0; r < BOARD_ROWS; r++) {
        for (let c = 0; c < BOARD_COLS; c++) {
          expect(grid[r][c]).not.toBeNull();
        }
      }
    });

    it('should not overwrite existing tiles', () => {
      const grid = makeEmptyGrid();
      const existing = createTile(GemColor.YELLOW, 3, 3);
      grid[3][3] = existing;

      const newTiles = fillEmpty(grid);

      expect(grid[3][3]).toBe(existing);
      expect(newTiles.length).toBe(BOARD_ROWS * BOARD_COLS - 1);
    });
  });
});
