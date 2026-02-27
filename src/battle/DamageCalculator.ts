import { GemColor, getGemCountMultiplier } from '../constants';
import { getElementMultiplier } from './ElementSystem';

export interface DamageInput {
  heroAttack: number;
  gemCount: number;
  comboMultiplier: number;
  critMultiplier: number;     // 1.0 = no crit, 1.5 = crit
  attackColor: GemColor;
  defenseColor: GemColor;
  leaderBonus: number;        // 1.0 = no bonus
}

export interface DamageResult {
  finalDamage: number;
  baseDamage: number;
  gemCountMod: number;
  comboMod: number;
  critMod: number;
  elementMod: number;
  leaderMod: number;
  isCrit: boolean;
  isAdvantage: boolean;
  isDisadvantage: boolean;
}

export function calculateDamage(input: DamageInput): DamageResult {
  const gemCountMod = getGemCountMultiplier(input.gemCount);
  const elementMod = getElementMultiplier(input.attackColor, input.defenseColor);
  const baseDamage = input.heroAttack * gemCountMod;

  const finalDamage = Math.round(
    baseDamage
    * input.comboMultiplier
    * input.critMultiplier
    * elementMod
    * input.leaderBonus,
  );

  return {
    finalDamage,
    baseDamage,
    gemCountMod,
    comboMod: input.comboMultiplier,
    critMod: input.critMultiplier,
    elementMod,
    leaderMod: input.leaderBonus,
    isCrit: input.critMultiplier > 1.0,
    isAdvantage: elementMod > 1.0,
    isDisadvantage: elementMod < 1.0,
  };
}
