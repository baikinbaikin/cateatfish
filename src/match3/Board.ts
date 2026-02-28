import { TileData, createTile, resetTileIdCounter } from './Tile';
import { BOARD_COLS, BOARD_ROWS, GEM_COLOR_COUNT, GemColor } from '../constants';
import { detectMatches, MatchGroup, MatchType, DetectMatchOptions } from './MatchDetector';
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
   *  Returns each step of the chain.
   *  @param initialMatches — player's direct matches (for bomb spawning from 5-match) */
  resolveChain(randomColor?: () => GemColor, initialMatches?: MatchGroup[]): ChainStep[] {
    const steps: ChainStep[] = [];

    // Spawn bombs from 5-match in initial matches
    if (initialMatches) {
      this.processBombSpawns(initialMatches);
    }

    // Detonate any matched bomb tiles (from initial matches)
    const initialDetonated = this.detonateBombs();

    // First: resolve current matched tiles
    let fillResult = resolveFill(this.grid, randomColor);
    let matches = detectMatches(this.grid);

    // If there were drops/fills or detonations, that's a step
    if (fillResult.drops.length > 0 || fillResult.newTiles.length > 0 || initialDetonated.length > 0) {
      steps.push({ matches: initialDetonated, fillResult });
    }

    // Chain: keep resolving while new matches form
    while (matches.length > 0) {
      this.processBombSpawns(matches);
      this.markMatches(matches);
      const chainDetonated = this.detonateBombs();
      fillResult = resolveFill(this.grid, randomColor);
      const nextMatches = detectMatches(this.grid);
      steps.push({ matches: [...matches, ...chainDetonated], fillResult });
      matches = nextMatches;
    }

    return steps;
  }

  /** For FIVE-type matches (5+ straight line), convert center tile to bomb. */
  private processBombSpawns(matches: MatchGroup[]): void {
    for (const match of matches) {
      if (match.type === MatchType.FIVE && match.tiles.length >= 5) {
        // Sort tiles by position to find center
        const sorted = [...match.tiles].sort((a, b) =>
          a.row !== b.row ? a.row - b.row : a.col - b.col,
        );
        const centerTile = sorted[Math.floor(sorted.length / 2)];

        // Don't overwrite existing bomb
        if (centerTile.special === 'bomb') continue;

        // Convert center to bomb — unmark so it isn't removed
        centerTile.matched = false;
        centerTile.special = 'bomb';
      }
    }
  }

  /** Detonate all matched bomb tiles: mark 3×3 area as matched.
   *  Returns extra match groups for the detonated tiles (grouped by color). */
  private detonateBombs(): MatchGroup[] {
    const allDetonated: TileData[] = [];
    let changed = true;

    while (changed) {
      changed = false;
      for (let r = 0; r < BOARD_ROWS; r++) {
        for (let c = 0; c < BOARD_COLS; c++) {
          const tile = this.grid[r][c];
          if (tile && tile.matched && tile.special === 'bomb') {
            tile.special = undefined; // consumed
            for (let dr = -1; dr <= 1; dr++) {
              for (let dc = -1; dc <= 1; dc++) {
                const nr = r + dr;
                const nc = c + dc;
                if (nr >= 0 && nr < BOARD_ROWS && nc >= 0 && nc < BOARD_COLS) {
                  const neighbor = this.grid[nr][nc];
                  if (neighbor && !neighbor.matched) {
                    neighbor.matched = true;
                    allDetonated.push(neighbor);
                    changed = true;
                  }
                }
              }
            }
          }
        }
      }
    }

    if (allDetonated.length === 0) return [];

    // Group detonated tiles by color as match groups
    const byColor = new Map<GemColor, TileData[]>();
    for (const t of allDetonated) {
      const arr = byColor.get(t.color) ?? [];
      arr.push(t);
      byColor.set(t.color, arr);
    }

    const groups: MatchGroup[] = [];
    for (const [color, tiles] of byColor) {
      groups.push({ tiles, color, type: MatchType.THREE });
    }

    return groups;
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
