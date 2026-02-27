import { describe, it, expect } from 'vitest';
import { HERO_DATABASE, getHeroDef, HeroRarity, HeroClass } from '../HeroDatabase';

describe('HeroDatabase', () => {
  it('should have exactly 8 heroes', () => {
    expect(HERO_DATABASE).toHaveLength(8);
  });

  it('should have unique IDs for all heroes', () => {
    const ids = HERO_DATABASE.map((h) => h.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('should return correct hero via getHeroDef', () => {
    const hero = getHeroDef('hero_fire');
    expect(hero).toBeDefined();
    expect(hero!.name).toBe('赤炎');
    expect(hero!.baseAttack).toBe(120);
  });

  it('should return undefined for non-existent ID', () => {
    expect(getHeroDef('hero_nonexistent')).toBeUndefined();
  });

  it('every hero should have a leaderSkill', () => {
    for (const hero of HERO_DATABASE) {
      expect(hero.leaderSkill).toBeDefined();
    }
  });

  it('should include new heroes (hero_yellow, hero_purple, hero_heart, hero_fire2, hero_blue2)', () => {
    const ids = HERO_DATABASE.map((h) => h.id);
    expect(ids).toContain('hero_yellow');
    expect(ids).toContain('hero_purple');
    expect(ids).toContain('hero_heart');
    expect(ids).toContain('hero_fire2');
    expect(ids).toContain('hero_blue2');
  });

  it('every hero should have rarity and heroClass', () => {
    for (const hero of HERO_DATABASE) {
      expect(hero.rarity).toBeDefined();
      expect(hero.heroClass).toBeDefined();
      expect(Object.values(HeroRarity)).toContain(hero.rarity);
      expect(Object.values(HeroClass)).toContain(hero.heroClass);
    }
  });

  it('should use baseHp and baseAttack fields', () => {
    for (const hero of HERO_DATABASE) {
      expect(hero.baseHp).toBeGreaterThan(0);
      expect(hero.baseAttack).toBeGreaterThan(0);
    }
  });
});
