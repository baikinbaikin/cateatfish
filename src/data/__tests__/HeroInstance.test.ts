import { describe, it, expect } from 'vitest';
import {
  scaledAttack,
  scaledHp,
  expThreshold,
  levelUpGoldCost,
  canLevelUp,
  MAX_LEVEL,
  HeroInstanceData,
} from '../HeroInstance';
import { HeroRarity } from '../HeroDatabase';

describe('HeroInstance formulas', () => {
  describe('scaledAttack', () => {
    it('Lv1 returns base value', () => {
      expect(scaledAttack(120, 1)).toBe(120);
    });

    it('Lv5 Uncommon: 120 * (1 + 4*0.08) = 120 * 1.32 = 158', () => {
      expect(scaledAttack(120, 5)).toBe(158);
    });

    it('Lv10: 120 * (1 + 9*0.08) = 120 * 1.72 = 206', () => {
      expect(scaledAttack(120, 10)).toBe(206);
    });
  });

  describe('scaledHp', () => {
    it('Lv1 returns base value', () => {
      expect(scaledHp(800, 1)).toBe(800);
    });

    it('Lv5: 800 * (1 + 4*0.10) = 800 * 1.40 = 1120', () => {
      expect(scaledHp(800, 5)).toBe(1120);
    });

    it('Lv10: 800 * (1 + 9*0.10) = 800 * 1.90 = 1520', () => {
      expect(scaledHp(800, 10)).toBe(1520);
    });
  });

  describe('expThreshold', () => {
    it('Lv1: 1^2 * 50 = 50', () => {
      expect(expThreshold(1)).toBe(50);
    });

    it('Lv5: 5^2 * 50 = 1250', () => {
      expect(expThreshold(5)).toBe(1250);
    });

    it('Lv9: 9^2 * 50 = 4050', () => {
      expect(expThreshold(9)).toBe(4050);
    });
  });

  describe('levelUpGoldCost', () => {
    it('Lv1 COMMON: 1 * 100 * 1.0 = 100', () => {
      expect(levelUpGoldCost(1, HeroRarity.COMMON)).toBe(100);
    });

    it('Lv5 UNCOMMON: 5 * 100 * 1.2 = 600', () => {
      expect(levelUpGoldCost(5, HeroRarity.UNCOMMON)).toBe(600);
    });

    it('Lv3 EPIC: 3 * 100 * 2.0 = 600', () => {
      expect(levelUpGoldCost(3, HeroRarity.EPIC)).toBe(600);
    });

    it('Lv1 LEGENDARY: 1 * 100 * 2.5 = 250', () => {
      expect(levelUpGoldCost(1, HeroRarity.LEGENDARY)).toBe(250);
    });
  });

  describe('canLevelUp', () => {
    it('returns true when EXP >= threshold and gold >= cost', () => {
      const inst: HeroInstanceData = { heroId: 'h1', level: 1, exp: 50 };
      // threshold Lv1 = 50, cost Lv1 UNCOMMON = 120
      expect(canLevelUp(inst, HeroRarity.UNCOMMON, 200)).toBe(true);
    });

    it('returns false when EXP < threshold', () => {
      const inst: HeroInstanceData = { heroId: 'h1', level: 1, exp: 49 };
      expect(canLevelUp(inst, HeroRarity.UNCOMMON, 200)).toBe(false);
    });

    it('returns false when gold < cost', () => {
      const inst: HeroInstanceData = { heroId: 'h1', level: 1, exp: 50 };
      // cost Lv1 UNCOMMON = 120
      expect(canLevelUp(inst, HeroRarity.UNCOMMON, 100)).toBe(false);
    });

    it('returns false when at MAX_LEVEL', () => {
      const inst: HeroInstanceData = { heroId: 'h1', level: MAX_LEVEL, exp: 999999 };
      expect(canLevelUp(inst, HeroRarity.COMMON, 999999)).toBe(false);
    });

    it('returns true at Lv9 with enough EXP and gold', () => {
      const inst: HeroInstanceData = { heroId: 'h1', level: 9, exp: 4050 };
      // cost Lv9 RARE = 9 * 100 * 1.5 = 1350
      expect(canLevelUp(inst, HeroRarity.RARE, 1350)).toBe(true);
    });
  });
});
