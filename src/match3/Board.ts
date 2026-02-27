import { TileData, createTile, resetTileIdCounter } from './Tile';
import { BOARD_COLS, BOARD_ROWS, GEM_COLOR_COUNT, GemColor } from '../constants';
import { detectMatches, MatchGroup, DetectMatchOptions } from './MatchDetector';
import { resolveFill, FillResult } from './BoardFiller';
import { canSwap } from './SwapValidator';
import { randomInt } from '../utils/MathUtils';

export interface SwapResult {
  valid: boolean;
  matches: MatchGroup[];
}

export interface ChainStep {
  matches: MatchGroup[];
  fillResult: FillResult;
}

export class Board {
  private grid: (TileData | null)[][];

  constructor() {
    this.grid = [];
    for (let r = 0; r < BOARD_ROWS; r++) {
      this.grid[r] = new Array(BOARD_COLS).fill(null);
    }
  }

  /** Initialize a new board with no pre-existing matches. */
  init(): void {
    resetTileIdCounter();
    for (let r = 0; r < BOARD_ROWS; r++) {
      for (let c = 0; c < BOARD_COLS; c++) {
        this.grid[r][c] = createTile(this.safeRandomColor(r, c), r, c);
      }
    }
  }

  /** Get a random color that won't create a match at (row, col). */
  private safeRandomColor(row: number, col: number): GemColor {
    const forbidden = new Set<GemColor>();

    // Check left 2
    if (col >= 2) {
      const a = this.grid[row][col - 1];
      const b = this.grid[row][col - 2];
      if (a && b && a.color === b.color) {
        forbidden.add(a.color);
      }
    }

    // Check up 2
    if (row >= 2) {
      const a = this.grid[row - 1][col];
      const b = this.grid[row - 2][col];
      if (a && b && a.color === b.color) {
        forbidden.add(a.color);
      }
    }

    let color: GemColor;
    let attempts = 0;
    do {
      color = randomInt(0, GEM_COLOR_COUNT - 1) as GemColor;
      attempts++;
    } while (forbidden.has(color) && attempts < 50);

    return color;
  }

  getTile(row: number, col: number): TileData | null {
    return this.grid[row]?.[col] ?? null;
  }

  getGrid(): (TileData | null)[][] {
    return this.grid;
  }

  /** Swap two tiles. Returns whether they were adjacent (actual swap performed). */
  swap(a: TileData, b: TileData, diagonal = false): boolean {
    if (!canSwap(this.grid, a, b, diagonal)) return false;

    // Swap in grid
    this.grid[a.row][a.col] = b;
    this.grid[b.row][b.col] = a;

    // Swap coordinates
    const tmpRow = a.row;
    const tmpCol = a.col;
    a.row = b.row;
    a.col = b.col;
    b.row = tmpRow;
    b.col = tmpCol;

    return true;
  }

  /** Detect current matches on the board. */
  findMatches(options?: DetectMatchOptions): MatchGroup[] {
    return detectMatches(this.grid, options);
  }

  /** Mark tiles in match groups as matched. */
  markMatches(groups: MatchGroup[]): void {
    for (const group of groups) {
      for (const tile of group.tiles) {
        tile.matched = true;
      }
    }
  }

  /** Resolve: remove matched → gravity → fill → detect new matches.
   *  Returns each step of the chain. */
  resolveChain(randomColor?: () => GemColor): ChainStep[] {
    const steps: ChainStep[] = [];

    // First: resolve current matched tiles
    let fillResult = resolveFill(this.grid, randomColor);
    let matches = detectMatches(this.grid);

    // If there were drops/fills, that's a step even without new matches initially
    if (fillResult.drops.length > 0 || fillResult.newTiles.length > 0) {
      steps.push({ matches: [], fillResult });
    }

    // Chain: keep resolving while new matches form
    while (matches.length > 0) {
      this.markMatches(matches);
      fillResult = resolveFill(this.grid, randomColor);
      const nextMatches = detectMatches(this.grid);
      steps.push({ matches, fillResult });
      matches = nextMatches;
    }

    return steps;
  }

  /** Check if any valid move exists. */
  hasValidMoves(diagonal = false): boolean {
    for (let r = 0; r < BOARD_ROWS; r++) {
      for (let c = 0; c < BOARD_COLS; c++) {
        const tile = this.grid[r][c];
        if (!tile || tile.matched) continue;

        // Try swap right
        if (c + 1 < BOARD_COLS) {
          const right = this.grid[r][c + 1];
          if (right && !right.matched) {
            if (this.wouldMatch(tile, right)) return true;
          }
        }
        // Try swap down
        if (r + 1 < BOARD_ROWS) {
          const down = this.grid[r + 1][c];
          if (down && !down.matched) {
            if (this.wouldMatch(tile, down)) return true;
          }
        }
        if (diagonal) {
          // Try swap down-right
          if (r + 1 < BOARD_ROWS && c + 1 < BOARD_COLS) {
            const dr = this.grid[r + 1][c + 1];
            if (dr && !dr.matched) {
              if (this.wouldMatch(tile, dr)) return true;
            }
          }
          // Try swap down-left
          if (r + 1 < BOARD_ROWS && c - 1 >= 0) {
            const dl = this.grid[r + 1][c - 1];
            if (dl && !dl.matched) {
              if (this.wouldMatch(tile, dl)) return true;
            }
          }
        }
      }
    }
    return false;
  }

  /** Check if swapping two tiles would produce a match. */
  private wouldMatch(a: TileData, b: TileData): boolean {
    // Temporarily swap
    this.grid[a.row][a.col] = b;
    this.grid[b.row][b.col] = a;
    const tmpRow = a.row, tmpCol = a.col;
    a.row = b.row; a.col = b.col;
    b.row = tmpRow; b.col = tmpCol;

    const matches = detectMatches(this.grid);
    const hasMatch = matches.length > 0;

    // Swap back
    this.grid[a.row][a.col] = b;
    this.grid[b.row][b.col] = a;
    const tmpRow2 = a.row, tmpCol2 = a.col;
    a.row = b.row; a.col = b.col;
    b.row = tmpRow2; b.col = tmpCol2;

    return hasMatch;
  }

  /** Shuffle the board (preserving matched flags). Guarantees at least one valid move. */
  shuffle(): void {
    // Collect all unmatched tiles
    const tiles: TileData[] = [];
    for (let r = 0; r < BOARD_ROWS; r++) {
      for (let c = 0; c < BOARD_COLS; c++) {
        const tile = this.grid[r][c];
        if (tile && !tile.matched) {
          tiles.push(tile);
        }
      }
    }

    let attempts = 0;
    do {
      // Fisher-Yates shuffle of colors
      for (let i = tiles.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmpColor = tiles[i].color;
        tiles[i].color = tiles[j].color;
        tiles[j].color = tmpColor;
      }
      attempts++;
    } while (!this.hasValidMoves() && attempts < 100);
  }

  /** Debug: print board as text grid. */
  toString(): string {
    const colorChars = ['R', 'B', 'G', 'Y', 'P', 'H'];
    return this.grid
      .map((row) =>
        row.map((t) => (t ? colorChars[t.color] : '.')).join(' '),
      )
      .join('\n');
  }
}
