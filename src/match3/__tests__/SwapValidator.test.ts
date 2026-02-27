import { describe, it, expect, beforeEach } from 'vitest';
import { isAdjacent, canSwap, isInBounds } from '../SwapValidator';
import { createTile, resetTileIdCounter, TileData } from '../Tile';
import { GemColor, BOARD_ROWS, BOARD_COLS } from '../../constants';

describe('SwapValidator', () => {
  beforeEach(() => {
    resetTileIdCounter();
  });

  describe('isAdjacent', () => {
    it('should return true for horizontal neighbors', () => {
      const a = createTile(GemColor.RED, 3, 3);
      const b = createTile(GemColor.BLUE, 3, 4);
      expect(isAdjacent(a, b)).toBe(true);
    });

    it('should return true for vertical neighbors', () => {
      const a = createTile(GemColor.RED, 3, 3);
      const b = createTile(GemColor.BLUE, 4, 3);
      expect(isAdjacent(a, b)).toBe(true);
    });

    it('should return false for diagonal neighbors (default)', () => {
      const a = createTile(GemColor.RED, 3, 3);
      const b = createTile(GemColor.BLUE, 4, 4);
      expect(isAdjacent(a, b)).toBe(false);
    });

    it('should return false for distant tiles', () => {
      const a = createTile(GemColor.RED, 0, 0);
      const b = createTile(GemColor.BLUE, 5, 5);
      expect(isAdjacent(a, b)).toBe(false);
    });

    it('should return true for diagonal neighbors when diagonal=true', () => {
      const a = createTile(GemColor.RED, 3, 3);
      const b = createTile(GemColor.BLUE, 4, 4);
      expect(isAdjacent(a, b, true)).toBe(true);
    });

    it('should return true for all 4 diagonal directions when diagonal=true', () => {
      const center = createTile(GemColor.RED, 3, 3);
      expect(isAdjacent(center, createTile(GemColor.BLUE, 2, 2), true)).toBe(true); // up-left
      expect(isAdjacent(center, createTile(GemColor.BLUE, 2, 4), true)).toBe(true); // up-right
      expect(isAdjacent(center, createTile(GemColor.BLUE, 4, 2), true)).toBe(true); // down-left
      expect(isAdjacent(center, createTile(GemColor.BLUE, 4, 4), true)).toBe(true); // down-right
    });

    it('should return false for distant tiles even when diagonal=true', () => {
      const a = createTile(GemColor.RED, 0, 0);
      const b = createTile(GemColor.BLUE, 2, 2);
      expect(isAdjacent(a, b, true)).toBe(false);
    });
  });

  describe('isInBounds', () => {
    it('should return true for valid positions', () => {
      expect(isInBounds(0, 0)).toBe(true);
      expect(isInBounds(3, 3)).toBe(true);
      expect(isInBounds(BOARD_ROWS - 1, BOARD_COLS - 1)).toBe(true);
    });

    it('should return false for out of bounds', () => {
      expect(isInBounds(-1, 0)).toBe(false);
      expect(isInBounds(0, -1)).toBe(false);
      expect(isInBounds(BOARD_ROWS, 0)).toBe(false);
      expect(isInBounds(0, BOARD_COLS)).toBe(false);
    });
  });

  describe('canSwap', () => {
    it('should return false for matched tiles', () => {
      const grid: (TileData | null)[][] = Array.from({ length: BOARD_ROWS }, () =>
        new Array(BOARD_COLS).fill(null),
      );
      const a = createTile(GemColor.RED, 0, 0);
      a.matched = true;
      const b = createTile(GemColor.BLUE, 0, 1);
      grid[0][0] = a;
      grid[0][1] = b;

      expect(canSwap(grid, a, b)).toBe(false);
    });
  });
});
