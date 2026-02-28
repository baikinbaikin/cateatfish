import { GemColor } from '../constants';

export interface TileData {
  color: GemColor;
  row: number;
  col: number;
  matched: boolean;
  id: number;
  special?: 'bomb';
}

let nextTileId = 0;

export function resetTileIdCounter(): void {
  nextTileId = 0;
}

export function createTile(color: GemColor, row: number, col: number): TileData {
  return {
    color,
    row,
    col,
    matched: false,
    id: nextTileId++,
  };
}
