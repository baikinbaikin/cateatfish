import { describe, it, expect, beforeEach } from 'vitest';
import { Board } from '../Board';
import { resetTileIdCounter } from '../Tile';
import { GemColor } from '../../constants';
import { injectTutorialBoard } from '../TutorialBoardSetup';

describe('TutorialBoard', () => {
  let board: Board;

  beforeEach(() => {
    resetTileIdCounter();
    board = new Board();
    board.init();
    injectTutorialBoard(board);
  });

  it('should have no matches after injection', () => {
    const matches = board.findMatches();
    expect(matches.length).toBe(0);
  });

  it('should produce RED triple when swapping (2,3)↔(3,3)', () => {
    const tileA = board.getTile(2, 3)!;
    const tileB = board.getTile(3, 3)!;
    expect(tileA.color).toBe(GemColor.RED);
    expect(tileB.color).toBe(GemColor.GREEN);

    board.swap(tileA, tileB);
    const matches = board.findMatches();

    // Should have at least one match that is RED
    const redMatches = matches.filter((m) => m.color === GemColor.RED);
    expect(redMatches.length).toBeGreaterThanOrEqual(1);

    // RED triple should be at row 3, cols 2-4
    const redTiles = redMatches[0].tiles;
    expect(redTiles.length).toBe(3);
    for (const tile of redTiles) {
      expect(tile.color).toBe(GemColor.RED);
    }
  });

  it('should produce BLUE triple when swapping (5,3)↔(5,4)', () => {
    const tileA = board.getTile(5, 3)!;
    const tileB = board.getTile(5, 4)!;
    expect(tileA.color).toBe(GemColor.BLUE);
    expect(tileB.color).toBe(GemColor.GREEN);

    board.swap(tileA, tileB);
    const matches = board.findMatches();

    // Should have at least one match that is BLUE
    const blueMatches = matches.filter((m) => m.color === GemColor.BLUE);
    expect(blueMatches.length).toBeGreaterThanOrEqual(1);

    // BLUE triple should be at row 5, cols 4-6
    const blueTiles = blueMatches[0].tiles;
    expect(blueTiles.length).toBe(3);
    for (const tile of blueTiles) {
      expect(tile.color).toBe(GemColor.BLUE);
    }
  });
});
