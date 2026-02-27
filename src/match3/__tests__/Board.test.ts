import { describe, it, expect, beforeEach } from 'vitest';
import { Board } from '../Board';
import { resetTileIdCounter } from '../Tile';
import { BOARD_ROWS, BOARD_COLS } from '../../constants';

describe('Board', () => {
  let board: Board;

  beforeEach(() => {
    resetTileIdCounter();
    board = new Board();
  });

  it('should initialize a 7x7 board with no matches', () => {
    board.init();

    // Check all cells are filled
    for (let r = 0; r < BOARD_ROWS; r++) {
      for (let c = 0; c < BOARD_COLS; c++) {
        const tile = board.getTile(r, c);
        expect(tile).not.toBeNull();
        expect(tile!.row).toBe(r);
        expect(tile!.col).toBe(c);
        expect(tile!.matched).toBe(false);
      }
    }

    // No pre-existing matches
    const matches = board.findMatches();
    expect(matches.length).toBe(0);
  });

  it('should swap adjacent tiles', () => {
    board.init();
    const a = board.getTile(0, 0)!;
    const b = board.getTile(0, 1)!;
    const result = board.swap(a, b);
    expect(result).toBe(true);
    expect(a.col).toBe(1);
    expect(b.col).toBe(0);

    // Grid should reflect swap
    expect(board.getTile(0, 0)).toBe(b);
    expect(board.getTile(0, 1)).toBe(a);
  });

  it('should not swap non-adjacent tiles', () => {
    board.init();
    const a = board.getTile(0, 0)!;
    const b = board.getTile(2, 2)!;

    const result = board.swap(a, b);
    expect(result).toBe(false);
  });

  it('should detect valid moves exist on init', () => {
    board.init();
    // A freshly initialized board should (almost certainly) have valid moves
    // If by extreme coincidence it doesn't, shuffle will fix it
    expect(board.hasValidMoves()).toBe(true);
  });

  it('should shuffle the board', () => {
    board.init();
    board.shuffle();
    // After shuffle, board should still have valid moves
    expect(board.hasValidMoves()).toBe(true);
    // Board should be different (extremely unlikely to be identical)
    // We just check it doesn't crash
  });

  it('should return null for out of bounds', () => {
    board.init();
    expect(board.getTile(-1, 0)).toBeNull();
    expect(board.getTile(0, -1)).toBeNull();
    expect(board.getTile(BOARD_ROWS, 0)).toBeNull();
    expect(board.getTile(0, BOARD_COLS)).toBeNull();
  });
});
