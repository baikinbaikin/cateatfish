import { describe, it, expect, beforeEach } from 'vitest';
import { detectMatches, MatchType } from '../MatchDetector';
import { createTile, resetTileIdCounter, TileData } from '../Tile';
import { GemColor, BOARD_ROWS, BOARD_COLS } from '../../constants';

function makeEmptyGrid(): (TileData | null)[][] {
  const grid: (TileData | null)[][] = [];
  for (let r = 0; r < BOARD_ROWS; r++) {
    grid[r] = new Array(BOARD_COLS).fill(null);
  }
  return grid;
}

function fillGrid(grid: (TileData | null)[][], colors: GemColor[][]): void {
  for (let r = 0; r < colors.length; r++) {
    for (let c = 0; c < colors[r].length; c++) {
      grid[r][c] = createTile(colors[r][c], r, c);
    }
  }
}

describe('MatchDetector', () => {
  beforeEach(() => {
    resetTileIdCounter();
  });

  it('should detect a horizontal match of 3', () => {
    const grid = makeEmptyGrid();
    const R = GemColor.RED, B = GemColor.BLUE;
    fillGrid(grid, [
      [R, R, R, B, B, B, R],
      [B, R, B, R, B, R, B],
      [R, B, R, B, R, B, R],
      [B, R, B, R, B, R, B],
      [R, B, R, B, R, B, R],
      [B, R, B, R, B, R, B],
      [R, B, R, B, R, B, R],
    ]);

    const matches = detectMatches(grid);
    expect(matches.length).toBe(2);

    const redMatch = matches.find(m => m.color === GemColor.RED);
    expect(redMatch).toBeDefined();
    expect(redMatch!.tiles.length).toBe(3);
    expect(redMatch!.type).toBe(MatchType.THREE);

    const blueMatch = matches.find(m => m.color === GemColor.BLUE);
    expect(blueMatch).toBeDefined();
    expect(blueMatch!.tiles.length).toBe(3);
  });

  it('should detect a vertical match of 3', () => {
    const grid = makeEmptyGrid();
    const R = GemColor.RED, B = GemColor.BLUE, G = GemColor.GREEN;
    fillGrid(grid, [
      [R, B, G, B, G, B, G],
      [R, G, B, G, B, G, B],
      [R, B, G, B, G, B, G],
      [B, G, B, G, B, G, B],
      [G, B, G, B, G, B, G],
      [B, G, B, G, B, G, B],
      [G, B, G, B, G, B, G],
    ]);

    const matches = detectMatches(grid);
    expect(matches.length).toBe(1);
    expect(matches[0].color).toBe(GemColor.RED);
    expect(matches[0].tiles.length).toBe(3);
  });

  it('should detect a match of 4', () => {
    const grid = makeEmptyGrid();
    const R = GemColor.RED, B = GemColor.BLUE, G = GemColor.GREEN;
    fillGrid(grid, [
      [R, R, R, R, B, G, B],
      [B, G, B, G, R, B, G],
      [G, B, G, B, G, G, B],
      [B, G, B, G, B, B, G],
      [G, B, G, B, G, G, B],
      [B, G, B, G, B, B, G],
      [G, B, G, B, G, G, B],
    ]);

    const matches = detectMatches(grid);
    const redMatch = matches.find(m => m.color === GemColor.RED);
    expect(redMatch).toBeDefined();
    expect(redMatch!.tiles.length).toBe(4);
    expect(redMatch!.type).toBe(MatchType.FOUR);
  });

  it('should detect a match of 5', () => {
    const grid = makeEmptyGrid();
    const R = GemColor.RED, B = GemColor.BLUE, G = GemColor.GREEN;
    fillGrid(grid, [
      [R, R, R, R, R, G, B],
      [B, G, B, G, B, B, G],
      [G, B, G, B, G, G, B],
      [B, G, B, G, B, B, G],
      [G, B, G, B, G, G, B],
      [B, G, B, G, B, B, G],
      [G, B, G, B, G, G, B],
    ]);

    const matches = detectMatches(grid);
    const redMatch = matches.find(m => m.color === GemColor.RED);
    expect(redMatch).toBeDefined();
    expect(redMatch!.tiles.length).toBe(5);
    expect(redMatch!.type).toBe(MatchType.FIVE);
  });

  it('should detect an L-shape match', () => {
    const grid = makeEmptyGrid();
    const R = GemColor.RED, B = GemColor.BLUE, G = GemColor.GREEN;
    // L-shape: 3 horizontal at row 0 + 3 vertical at col 0
    fillGrid(grid, [
      [R, R, R, B, G, B, G],
      [R, G, B, G, B, G, B],
      [R, B, G, B, G, B, G],
      [B, G, B, G, B, G, B],
      [G, B, G, B, G, B, G],
      [B, G, B, G, B, G, B],
      [G, B, G, B, G, B, G],
    ]);

    const matches = detectMatches(grid);
    const redMatch = matches.find(m => m.color === GemColor.RED);
    expect(redMatch).toBeDefined();
    expect(redMatch!.tiles.length).toBe(5); // 3 + 3 - 1 shared = 5
    expect([MatchType.L_SHAPE, MatchType.T_SHAPE]).toContain(redMatch!.type);
  });

  it('should return no matches on a valid board', () => {
    const grid = makeEmptyGrid();
    const R = GemColor.RED, B = GemColor.BLUE, G = GemColor.GREEN;
    const Y = GemColor.YELLOW, P = GemColor.PURPLE, H = GemColor.HEART;
    fillGrid(grid, [
      [R, B, G, Y, P, H, R],
      [B, G, Y, P, H, R, B],
      [G, Y, P, H, R, B, G],
      [Y, P, H, R, B, G, Y],
      [P, H, R, B, G, Y, P],
      [H, R, B, G, Y, P, H],
      [R, B, G, Y, P, H, R],
    ]);

    const matches = detectMatches(grid);
    expect(matches.length).toBe(0);
  });
});
