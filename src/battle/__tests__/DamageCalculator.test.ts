import { describe, it, expect } from 'vitest';
import { calculateDamage } from '../DamageCalculator';
import { GemColor } from '../../constants';

describe('DamageCalculator', () => {
  it('should calculate base damage with 3 gems', () => {
    const result = calculateDamage({
      heroAttack: 100,
      gemCount: 3,
      comboMultiplier: 1.0,
      critMultiplier: 1.0,
      attackColor: GemColor.RED,
      defenseColor: GemColor.RED, // neutral
      leaderBonus: 1.0,
    });

    expect(result.finalDamage).toBe(100); // 100 * 1.0 * 1.0 * 1.0 * 1.0 * 1.0
    expect(result.gemCountMod).toBe(1.0);
  });

  it('should apply gem count multiplier for 4 gems (1.5x)', () => {
    const result = calculateDamage({
      heroAttack: 100,
      gemCount: 4,
      comboMultiplier: 1.0,
      critMultiplier: 1.0,
      attackColor: GemColor.RED,
      defenseColor: GemColor.RED,
      leaderBonus: 1.0,
    });

    expect(result.finalDamage).toBe(150);
    expect(result.gemCountMod).toBe(1.5);
  });

  it('should apply gem count multiplier for 5 gems (2.0x)', () => {
    const result = calculateDamage({
      heroAttack: 100,
      gemCount: 5,
      comboMultiplier: 1.0,
      critMultiplier: 1.0,
      attackColor: GemColor.RED,
      defenseColor: GemColor.RED,
      leaderBonus: 1.0,
    });

    expect(result.finalDamage).toBe(200);
  });

  it('should apply 2.5x for 6+ gems', () => {
    const result = calculateDamage({
      heroAttack: 100,
      gemCount: 7,
      comboMultiplier: 1.0,
      critMultiplier: 1.0,
      attackColor: GemColor.RED,
      defenseColor: GemColor.RED,
      leaderBonus: 1.0,
    });

    expect(result.finalDamage).toBe(250);
  });

  it('should apply element advantage (1.5x)', () => {
    const result = calculateDamage({
      heroAttack: 100,
      gemCount: 3,
      comboMultiplier: 1.0,
      critMultiplier: 1.0,
      attackColor: GemColor.RED,
      defenseColor: GemColor.GREEN,
      leaderBonus: 1.0,
    });

    expect(result.finalDamage).toBe(150);
    expect(result.isAdvantage).toBe(true);
  });

  it('should apply element disadvantage (0.75x)', () => {
    const result = calculateDamage({
      heroAttack: 100,
      gemCount: 3,
      comboMultiplier: 1.0,
      critMultiplier: 1.0,
      attackColor: GemColor.GREEN,
      defenseColor: GemColor.RED,
      leaderBonus: 1.0,
    });

    expect(result.finalDamage).toBe(75);
    expect(result.isDisadvantage).toBe(true);
  });

  it('should apply combo multiplier', () => {
    const result = calculateDamage({
      heroAttack: 100,
      gemCount: 3,
      comboMultiplier: 1.5,
      critMultiplier: 1.0,
      attackColor: GemColor.RED,
      defenseColor: GemColor.RED,
      leaderBonus: 1.0,
    });

    expect(result.finalDamage).toBe(150);
  });

  it('should apply all multipliers combined', () => {
    const result = calculateDamage({
      heroAttack: 120,
      gemCount: 4,      // 1.5x
      comboMultiplier: 1.25,
      critMultiplier: 1.0,
      attackColor: GemColor.RED,
      defenseColor: GemColor.GREEN, // 1.5x
      leaderBonus: 1.0,
    });

    // 120 * 1.5 * 1.25 * 1.0 * 1.5 * 1.0 = 337.5 → 338
    expect(result.finalDamage).toBe(338);
  });
});
