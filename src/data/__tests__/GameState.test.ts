import { describe, it, expect, beforeEach } from 'vitest';
import { GameState } from '../GameState';

describe('GameState', () => {
  beforeEach(() => {
    GameState.reset();
  });

  describe('getHeroInstance', () => {
    it('returns default {level:1, exp:0} for new hero', () => {
      const inst = GameState.getHeroInstance('hero_fire');
      expect(inst.heroId).toBe('hero_fire');
      expect(inst.level).toBe(1);
      expect(inst.exp).toBe(0);
    });

    it('returns same instance on subsequent calls', () => {
      const a = GameState.getHeroInstance('hero_fire');
      a.exp = 100;
      const b = GameState.getHeroInstance('hero_fire');
      expect(b.exp).toBe(100);
    });
  });

  describe('addExpToParty', () => {
    it('adds EXP to all party members', () => {
      // Default party: hero_fire, hero_water, hero_nature
      GameState.addExpToParty(50);
      expect(GameState.getHeroInstance('hero_fire').exp).toBe(50);
      expect(GameState.getHeroInstance('hero_water').exp).toBe(50);
      expect(GameState.getHeroInstance('hero_nature').exp).toBe(50);
    });

    it('accumulates EXP across multiple calls', () => {
      GameState.addExpToParty(30);
      GameState.addExpToParty(20);
      expect(GameState.getHeroInstance('hero_fire').exp).toBe(50);
    });
  });

  describe('spendGold', () => {
    it('returns true and deducts when gold sufficient', () => {
      GameState.addGold(500);
      const result = GameState.spendGold(200);
      expect(result).toBe(true);
      expect(GameState.gold).toBe(300);
    });

    it('returns false and does not deduct when gold insufficient', () => {
      GameState.addGold(100);
      const result = GameState.spendGold(200);
      expect(result).toBe(false);
      expect(GameState.gold).toBe(100);
    });
  });

  describe('levelUpHero', () => {
    it('levels up hero when EXP and gold sufficient', () => {
      GameState.addGold(500);
      // hero_fire is UNCOMMON → cost Lv1 = 1*100*1.2 = 120, threshold = 50
      const inst = GameState.getHeroInstance('hero_fire');
      inst.exp = 50;

      const result = GameState.levelUpHero('hero_fire');
      expect(result).toBe(true);
      expect(inst.level).toBe(2);
      expect(inst.exp).toBe(0); // 50 - 50
      expect(GameState.gold).toBe(380); // 500 - 120
    });

    it('returns false when EXP insufficient', () => {
      GameState.addGold(500);
      const inst = GameState.getHeroInstance('hero_fire');
      inst.exp = 10; // need 50

      const result = GameState.levelUpHero('hero_fire');
      expect(result).toBe(false);
      expect(inst.level).toBe(1);
    });

    it('returns false when gold insufficient', () => {
      GameState.addGold(50); // need 120 for UNCOMMON Lv1
      const inst = GameState.getHeroInstance('hero_fire');
      inst.exp = 50;

      const result = GameState.levelUpHero('hero_fire');
      expect(result).toBe(false);
      expect(inst.level).toBe(1);
      expect(GameState.gold).toBe(50); // unchanged
    });

    it('returns false for unknown hero', () => {
      GameState.addGold(9999);
      const result = GameState.levelUpHero('hero_nonexistent');
      expect(result).toBe(false);
    });

    it('carries over excess EXP after level up', () => {
      GameState.addGold(500);
      const inst = GameState.getHeroInstance('hero_fire');
      inst.exp = 80; // threshold 50, so 30 left over

      GameState.levelUpHero('hero_fire');
      expect(inst.level).toBe(2);
      expect(inst.exp).toBe(30);
    });
  });
});
