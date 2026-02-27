import { HeroRarity, RARITY_MULTIPLIER } from './HeroDatabase';

export interface HeroInstanceData {
  heroId: string;
  level: number;   // 1 ~ MAX_LEVEL
  exp: number;     // accumulated EXP
}

export const MAX_LEVEL = 10;

/** ATK at given level: baseATK * (1 + (lv-1) * 0.08) */
export function scaledAttack(baseAttack: number, level: number): number {
  return Math.round(baseAttack * (1 + (level - 1) * 0.08));
}

/** HP at given level: baseHP * (1 + (lv-1) * 0.10) */
export function scaledHp(baseHp: number, level: number): number {
  return Math.round(baseHp * (1 + (level - 1) * 0.10));
}

/** EXP required to reach *next* level from current level. */
export function expThreshold(level: number): number {
  return level * level * 50;
}

/** Gold cost to level up from current level. */
export function levelUpGoldCost(level: number, rarity: HeroRarity): number {
  const mult = RARITY_MULTIPLIER[rarity];
  return Math.round(level * 100 * mult);
}

/** Whether hero can level up given current state. */
export function canLevelUp(
  instance: HeroInstanceData,
  rarity: HeroRarity,
  gold: number,
): boolean {
  if (instance.level >= MAX_LEVEL) return false;
  if (instance.exp < expThreshold(instance.level)) return false;
  if (gold < levelUpGoldCost(instance.level, rarity)) return false;
  return true;
}
