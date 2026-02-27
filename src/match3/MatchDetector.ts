import { TileData } from './Tile';
import { BOARD_COLS, BOARD_ROWS, GemColor } from '../constants';

export enum MatchType {
  THREE = 'three',
  FOUR = 'four',
  FIVE = 'five',
  L_SHAPE = 'l_shape',
  T_SHAPE = 't_shape',
}

export interface MatchGroup {
  tiles: TileData[];
  color: GemColor;
  type: MatchType;
}

export interface DetectMatchOptions {
  includeMatched?: boolean;
}

export function detectMatches(
  grid: (TileData | null)[][],
  options?: DetectMatchOptions,
): MatchGroup[] {
  const includeMatched = options?.includeMatched ?? false;
  const horizontalRuns = findHorizontalRuns(grid, includeMatched);
  const verticalRuns = findVerticalRuns(grid, includeMatched);
  const merged = mergeOverlapping(horizontalRuns, verticalRuns);
  return merged;
}

function findHorizontalRuns(grid: (TileData | null)[][], includeMatched: boolean): TileData[][] {
  const runs: TileData[][] = [];

  for (let r = 0; r < BOARD_ROWS; r++) {
    let runStart = 0;
    while (runStart < BOARD_COLS) {
      const tile = grid[r][runStart];
      if (!tile || (!includeMatched && tile.matched)) {
        runStart++;
        continue;
      }

      let runEnd = runStart + 1;
      while (runEnd < BOARD_COLS) {
        const next = grid[r][runEnd];
        if (!next || (!includeMatched && next.matched) || next.color !== tile.color) break;
        runEnd++;
      }

      const length = runEnd - runStart;
      if (length >= 3) {
        const run: TileData[] = [];
        for (let c = runStart; c < runEnd; c++) {
          run.push(grid[r][c]!);
        }
        runs.push(run);
      }

      runStart = runEnd;
    }
  }

  return runs;
}

function findVerticalRuns(grid: (TileData | null)[][], includeMatched: boolean): TileData[][] {
  const runs: TileData[][] = [];

  for (let c = 0; c < BOARD_COLS; c++) {
    let runStart = 0;
    while (runStart < BOARD_ROWS) {
      const tile = grid[runStart][c];
      if (!tile || (!includeMatched && tile.matched)) {
        runStart++;
        continue;
      }

      let runEnd = runStart + 1;
      while (runEnd < BOARD_ROWS) {
        const next = grid[runEnd][c];
        if (!next || (!includeMatched && next.matched) || next.color !== tile.color) break;
        runEnd++;
      }

      const length = runEnd - runStart;
      if (length >= 3) {
        const run: TileData[] = [];
        for (let r = runStart; r < runEnd; r++) {
          run.push(grid[r][c]!);
        }
        runs.push(run);
      }

      runStart = runEnd;
    }
  }

  return runs;
}

function mergeOverlapping(hRuns: TileData[][], vRuns: TileData[][]): MatchGroup[] {
  // Build adjacency: group runs that share tiles
  const allRuns = [...hRuns, ...vRuns];
  const tileToRuns = new Map<number, number[]>(); // tileId -> run indices

  allRuns.forEach((run, idx) => {
    for (const tile of run) {
      const existing = tileToRuns.get(tile.id) ?? [];
      existing.push(idx);
      tileToRuns.set(tile.id, existing);
    }
  });

  // Union-Find to merge overlapping runs
  const parent = allRuns.map((_, i) => i);

  function find(x: number): number {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  }

  function union(a: number, b: number): void {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent[ra] = rb;
  }

  for (const runIndices of tileToRuns.values()) {
    for (let i = 1; i < runIndices.length; i++) {
      union(runIndices[0], runIndices[i]);
    }
  }

  // Collect groups
  const groups = new Map<number, Set<TileData>>();
  allRuns.forEach((run, idx) => {
    const root = find(idx);
    if (!groups.has(root)) {
      groups.set(root, new Set());
    }
    const set = groups.get(root)!;
    for (const tile of run) {
      set.add(tile);
    }
  });

  // Classify each group
  const result: MatchGroup[] = [];
  for (const tiles of groups.values()) {
    const tileArray = [...tiles];
    if (tileArray.length === 0) continue;

    const color = tileArray[0].color;
    const type = classifyMatch(tileArray, hRuns, vRuns);
    result.push({ tiles: tileArray, color, type });
  }

  return result;
}

function classifyMatch(
  tiles: TileData[],
  hRuns: TileData[][],
  vRuns: TileData[][],
): MatchType {
  const tileIds = new Set(tiles.map((t) => t.id));

  // Check which original runs contributed to this group
  const contributingH = hRuns.filter((run) => run.some((t) => tileIds.has(t.id)));
  const contributingV = vRuns.filter((run) => run.some((t) => tileIds.has(t.id)));

  const hasH = contributingH.length > 0;
  const hasV = contributingV.length > 0;

  if (hasH && hasV) {
    // L or T shape
    const totalTiles = tiles.length;
    if (totalTiles >= 7) return MatchType.T_SHAPE; // T or + shape
    // Check if any run has 3+ in both directions
    const maxH = Math.max(...contributingH.map((r) => r.length), 0);
    const maxV = Math.max(...contributingV.map((r) => r.length), 0);
    if (maxH >= 3 && maxV >= 3) return MatchType.T_SHAPE;
    return MatchType.L_SHAPE;
  }

  // Single direction
  if (tiles.length >= 5) return MatchType.FIVE;
  if (tiles.length >= 4) return MatchType.FOUR;
  return MatchType.THREE;
}
