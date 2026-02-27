import { TileData } from './Tile';
import { BOARD_COLS, BOARD_ROWS } from '../constants';

export function isAdjacent(a: TileData, b: TileData, diagonal = false): boolean {
  const dr = Math.abs(a.row - b.row);
  const dc = Math.abs(a.col - b.col);
  if ((dr === 1 && dc === 0) || (dr === 0 && dc === 1)) return true;
  if (diagonal && dr === 1 && dc === 1) return true;
  return false;
}

export function isInBounds(row: number, col: number): boolean {
  return row >= 0 && row < BOARD_ROWS && col >= 0 && col < BOARD_COLS;
}

export function canSwap(
  grid: (TileData | null)[][],
  a: TileData,
  b: TileData,
  diagonal = false,
): boolean {
  if (!isAdjacent(a, b, diagonal)) return false;
  if (a.matched || b.matched) return false;
  if (!grid[a.row]?.[a.col] || !grid[b.row]?.[b.col]) return false;
  return true;
}
