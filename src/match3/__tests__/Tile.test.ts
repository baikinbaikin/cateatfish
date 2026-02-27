import { describe, it, expect, beforeEach } from 'vitest';
import { createTile, resetTileIdCounter } from '../Tile';
import { GemColor } from '../../constants';

describe('Tile', () => {
  beforeEach(() => {
    resetTileIdCounter();
  });

  it('should create a tile with correct properties', () => {
    const tile = createTile(GemColor.RED, 2, 3);
    expect(tile.color).toBe(GemColor.RED);
    expect(tile.row).toBe(2);
    expect(tile.col).toBe(3);
    expect(tile.matched).toBe(false);
  });

  it('should assign unique incrementing IDs', () => {
    const t1 = createTile(GemColor.RED, 0, 0);
    const t2 = createTile(GemColor.BLUE, 0, 1);
    const t3 = createTile(GemColor.GREEN, 0, 2);
    expect(t1.id).toBe(0);
    expect(t2.id).toBe(1);
    expect(t3.id).toBe(2);
  });

  it('should reset ID counter', () => {
    createTile(GemColor.RED, 0, 0);
    createTile(GemColor.BLUE, 0, 1);
    resetTileIdCounter();
    const tile = createTile(GemColor.GREEN, 0, 0);
    expect(tile.id).toBe(0);
  });
});
