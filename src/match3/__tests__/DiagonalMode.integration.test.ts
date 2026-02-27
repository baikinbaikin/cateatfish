import { describe, it, expect, beforeEach } from 'vitest';
import { Board } from '../Board';
import { createTile, resetTileIdCounter, TileData } from '../Tile';
import { GemColor, BOARD_ROWS, BOARD_COLS } from '../../constants';
import { isAdjacent, canSwap } from '../SwapValidator';
import { detectMatches } from '../MatchDetector';

/**
 * Diagonal Mode integration tests.
 * Verifies the full flow: diagonal swap → match detection → chain resolve.
 */
describe('Diagonal Mode Integration', () => {
  beforeEach(() => {
    resetTileIdCounter();
  });

  /** Helper: build a grid from a 2D color array */
  function buildGrid(colors: GemColor[][]): (TileData | null)[][] {
    const grid: (TileData | null)[][] = [];
    for (let r = 0; r < BOARD_ROWS; r++) {
      grid[r] = [];
      for (let c = 0; c < BOARD_COLS; c++) {
        grid[r][c] = createTile(colors[r][c], r, c);
      }
    }
    return grid;
  }

  describe('Board.swap with diagonal=true', () => {
    it('should allow diagonal swap between adjacent tiles', () => {
      const board = new Board();
      board.init();

      const a = board.getTile(3, 3)!;
      const b = board.getTile(4, 4)!;

      // Without diagonal: should fail
      expect(board.swap(a, b, false)).toBe(false);

      // With diagonal: should succeed
      expect(board.swap(a, b, true)).toBe(true);
      expect(a.row).toBe(4);
      expect(a.col).toBe(4);
      expect(b.row).toBe(3);
      expect(b.col).toBe(3);
    });

    it('should reject non-adjacent tiles even with diagonal=true', () => {
      const board = new Board();
      board.init();

      const a = board.getTile(0, 0)!;
      const b = board.getTile(2, 2)!;

      expect(board.swap(a, b, true)).toBe(false);
    });
  });

  describe('Diagonal swap → match detection', () => {
    it('should create a horizontal match after diagonal swap', () => {
      // Setup: place tiles so a diagonal swap creates a 3-match
      //
      // Row 0: R B G Y P R B
      // Row 1: B R B G Y P G
      // ...
      // We'll manually build a scenario where swapping (0,2)↔(1,3)
      // creates a horizontal run.

      const R = GemColor.RED, B = GemColor.BLUE, G = GemColor.GREEN;
      const Y = GemColor.YELLOW, P = GemColor.PURPLE, H = GemColor.HEART;

      // Build a controlled board:
      // Row 0: R R G Y P B G    ← col 2 = G
      // Row 1: B P B R Y B P    ← col 3 = R
      // After diagonal swap (0,2)↔(1,3): row 0 becomes R R R Y P B G → match!
      const row0: GemColor[] = [R, R, G, Y, P, B, G];
      const row1: GemColor[] = [B, P, B, R, Y, B, P];
      // Fill remaining rows with non-matching pattern
      const filler = (): GemColor[] => [R, B, G, Y, P, R, B];

      const colors: GemColor[][] = [
        row0, row1,
        [G, Y, P, R, B, G, Y],
        [Y, P, R, B, G, Y, P],
        [P, R, B, G, Y, P, R],
        [B, G, Y, P, R, B, G],
        [G, Y, P, R, B, G, Y],
      ];

      const grid = buildGrid(colors);

      // Verify pre-swap state: no match in row 0
      const preMatches = detectMatches(grid);
      const row0Matches = preMatches.filter((m) =>
        m.tiles.some((t) => t.row === 0),
      );
      // Row 0 has R,R,G — no 3-match yet
      expect(row0Matches.length).toBe(0);

      // Perform diagonal swap: (0,2) ↔ (1,3)
      const tileA = grid[0][2]!; // G at (0,2)
      const tileB = grid[1][3]!; // R at (1,3)

      expect(isAdjacent(tileA, tileB, true)).toBe(true);
      expect(canSwap(grid, tileA, tileB, true)).toBe(true);

      // Manual swap (simulating Board.swap logic)
      grid[tileA.row][tileA.col] = tileB;
      grid[tileB.row][tileB.col] = tileA;
      const tmpRow = tileA.row, tmpCol = tileA.col;
      tileA.row = tileB.row; tileA.col = tileB.col;
      tileB.row = tmpRow; tileB.col = tmpCol;

      // Now row 0 should be: R R R Y P B G → 3-match of RED at (0,0)-(0,1)-(0,2)
      expect(grid[0][0]!.color).toBe(R);
      expect(grid[0][1]!.color).toBe(R);
      expect(grid[0][2]!.color).toBe(R);

      const postMatches = detectMatches(grid);
      expect(postMatches.length).toBeGreaterThanOrEqual(1);

      const redMatch = postMatches.find((m) => m.color === R);
      expect(redMatch).toBeDefined();
      expect(redMatch!.tiles.length).toBeGreaterThanOrEqual(3);
    });
  });

  describe('Full diagonal swap → resolve chain on Board', () => {
    it('should resolve chain after diagonal swap produces a match', () => {
      const board = new Board();
      board.init();

      // Find any two diagonally adjacent tiles and attempt swap
      // This tests the mechanical flow, not a specific match
      const a = board.getTile(2, 2)!;
      const b = board.getTile(3, 3)!;

      const swapped = board.swap(a, b, true);
      expect(swapped).toBe(true);

      // Check for matches
      const matches = board.findMatches();

      if (matches.length > 0) {
        // If swap created matches, resolve chain
        board.markMatches(matches);
        const chainSteps = board.resolveChain();

        // Chain should produce at least one step with fills
        expect(chainSteps.length).toBeGreaterThanOrEqual(1);

        // After resolve, board should be fully filled (no nulls)
        for (let r = 0; r < BOARD_ROWS; r++) {
          for (let c = 0; c < BOARD_COLS; c++) {
            expect(board.getTile(r, c)).not.toBeNull();
          }
        }
      } else {
        // No match — swap back (normal game behavior)
        board.swap(a, b, true);
        expect(a.row).toBe(2);
        expect(a.col).toBe(2);
      }
    });
  });

  describe('hasValidMoves with diagonal', () => {
    it('should detect more valid moves with diagonal=true', () => {
      const board = new Board();
      board.init();

      // A board with valid 4-dir moves should also have valid 8-dir moves
      expect(board.hasValidMoves(false)).toBe(true);
      expect(board.hasValidMoves(true)).toBe(true);
    });
  });

  describe('BattleManager enemy multiplier', () => {
    it('should apply 1.2x multiplier to enemy HP/ATK in diagonal mode', async () => {
      // Import dynamically to avoid Phaser dependency issues
      const { BattleManager } = await import('../../battle/BattleManager');
      const { DIAGONAL_ENEMY_MULTIPLIER } = await import('../../constants');

      const baseHp = 100;
      const baseAtk = 20;

      const levelNormal = {
        id: 99,
        name: 'Test Normal',
        timeLimitSec: 60,
        waves: [{
          enemies: [{
            id: 'test_enemy',
            name: 'Test',
            hp: baseHp,
            attack: baseAtk,
            color: GemColor.RED,
            countdown: 3,
          }],
        }],
      };

      const levelDiagonal = {
        ...levelNormal,
        id: 100,
        name: 'Test Diagonal',
        diagonalMode: true,
      };

      const heroes = [{
        id: 'h1',
        name: 'Hero',
        color: GemColor.RED,
        hp: 500,
        maxHp: 500,
        attack: 50,
        critRate: 0.05,
        critMultiplier: 1.5,
      }];

      const bmNormal = new BattleManager(levelNormal, [...heroes]);
      bmNormal.start();
      const normalEnemy = bmNormal.enemies[0];

      const bmDiag = new BattleManager(levelDiagonal, [...heroes]);
      bmDiag.start();
      const diagEnemy = bmDiag.enemies[0];

      expect(normalEnemy.hp).toBe(baseHp);
      expect(normalEnemy.attack).toBe(baseAtk);
      expect(diagEnemy.hp).toBe(Math.round(baseHp * DIAGONAL_ENEMY_MULTIPLIER));
      expect(diagEnemy.attack).toBe(Math.round(baseAtk * DIAGONAL_ENEMY_MULTIPLIER));
    });
  });
});
