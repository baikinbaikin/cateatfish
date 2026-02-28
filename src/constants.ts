// === Display ===
export const GAME_WIDTH = 360;
export const GAME_HEIGHT = 640;

// === Board ===
export const BOARD_COLS = 7;
export const BOARD_ROWS = 7;
export const TILE_SIZE = 40;
export const BOARD_OFFSET_X = (GAME_WIDTH - BOARD_COLS * TILE_SIZE) / 2;
export const BOARD_OFFSET_Y = 310;

// === Gem Colors ===
export enum GemColor {
  RED = 0,
  BLUE = 1,
  GREEN = 2,
  YELLOW = 3,
  PURPLE = 4,
  HEART = 5,
}

export const GEM_COLOR_COUNT = 6;

export const GEM_COLOR_NAMES: Record<GemColor, string> = {
  [GemColor.RED]: 'red',
  [GemColor.BLUE]: 'blue',
  [GemColor.GREEN]: 'green',
  [GemColor.YELLOW]: 'yellow',
  [GemColor.PURPLE]: 'purple',
  [GemColor.HEART]: 'heart',
};

export const GEM_COLOR_DISPLAY: Record<GemColor, string> = {
  [GemColor.RED]: '紅',
  [GemColor.BLUE]: '藍',
  [GemColor.GREEN]: '綠',
  [GemColor.YELLOW]: '黃',
  [GemColor.PURPLE]: '紫',
  [GemColor.HEART]: '心',
};

export const GEM_COLOR_HEX: Record<GemColor, number> = {
  [GemColor.RED]: 0xe74c3c,
  [GemColor.BLUE]: 0x3498db,
  [GemColor.GREEN]: 0x2ecc71,
  [GemColor.YELLOW]: 0xf1c40f,
  [GemColor.PURPLE]: 0x9b59b6,
  [GemColor.HEART]: 0xff69b4,
};

// === Chain Timer ===
export const CHAIN_TIMER_DURATION = 5000; // 5 seconds in ms

// === Combo ===
export const COMBO_BASE = 1.0;
export const COMBO_INCREMENT = 0.25;

// === Gem Count Multiplier ===
export const GEM_COUNT_MULTIPLIER: Record<number, number> = {
  3: 1.0,
  4: 1.5,
  5: 2.0,
};
// 6+ defaults to 2.5x

export function getGemCountMultiplier(count: number): number {
  if (count <= 2) return 0;
  if (count >= 6) return 2.5;
  return GEM_COUNT_MULTIPLIER[count] ?? 2.5;
}

// === Element Affinity ===
export const ELEMENT_ADVANTAGE = 1.5;
export const ELEMENT_DISADVANTAGE = 0.75;
export const ELEMENT_NEUTRAL = 1.0;

// === Animation Durations (ms) ===
export const ANIM_SWAP = 150;
export const ANIM_MATCH_HIGHLIGHT = 100;
export const ANIM_DESTROY = 200;
export const ANIM_DROP = 100; // per row
export const ANIM_FILL = 100; // per row

// === Battle ===
export const MAX_PARTY_SIZE = 5;
export const MAX_WAVES = 3;
export const DIAGONAL_ENEMY_MULTIPLIER = 1.2;

// === Crit ===
export const CRIT_RATE_BASE = 0.05;
export const CRIT_MULTIPLIER_DEFAULT = 1.5;

// === Audio ===
export const DEFAULT_MUSIC_VOLUME = 0.8;
export const DEFAULT_SFX_VOLUME = 1.0;

// === Version ===
export const VERSION = '0.13.0';
