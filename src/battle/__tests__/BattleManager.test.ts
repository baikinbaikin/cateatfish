import { describe, it, expect, beforeEach, vi } from 'vitest';
import { BattleManager, BattleHero } from '../BattleManager';
import { LevelDef } from '../WaveManager';
import { GemColor, CRIT_RATE_BASE, CRIT_MULTIPLIER_DEFAULT } from '../../constants';
import { HeroDef, HeroRarity, HeroClass } from '../../data/HeroDatabase';

const testLevel: LevelDef = {
  id: 1,
  name: 'Test Level',
  timeLimitSec: 60,
  waves: [
    {
      enemies: [
        { id: 'slime_1', name: 'Slime', hp: 100, attack: 50, color: GemColor.GREEN, countdown: 2 },
      ],
    },
    {
      enemies: [
        { id: 'boss_1', name: 'Boss', hp: 500, attack: 100, color: GemColor.RED, countdown: 3, isBoss: true },
      ],
    },
  ],
};

const testHeroes: BattleHero[] = [
  { id: 'hero_1', name: 'Fire', color: GemColor.RED, hp: 500, maxHp: 500, attack: 100, critRate: CRIT_RATE_BASE, critMultiplier: CRIT_MULTIPLIER_DEFAULT },
  { id: 'hero_2', name: 'Water', color: GemColor.BLUE, hp: 500, maxHp: 500, attack: 80, critRate: CRIT_RATE_BASE, critMultiplier: CRIT_MULTIPLIER_DEFAULT },
];

describe('BattleManager', () => {
  let bm: BattleManager;

  beforeEach(() => {
    const heroes = testHeroes.map((h) => ({ ...h }));
    bm = new BattleManager(testLevel, heroes);
  });

  it('should start in INIT state', () => {
    expect(bm.state).toBe('INIT');
  });

  it('should spawn first wave on start', () => {
    bm.start();
    expect(bm.state).toBe('PLAYER');
    expect(bm.enemies.length).toBe(1);
    expect(bm.enemies[0].name).toBe('Slime');
    expect(bm.currentWave).toBe(0);
  });

  it('should resolve matches and deal damage', () => {
    bm.start();

    const result = bm.resolveMatches({
      matches: [
        { tiles: [{ id: 0 }, { id: 1 }, { id: 2 }] as any, color: GemColor.RED, type: 'three' as any },
      ],
      chainSteps: [],
      comboMultiplier: 1.0,
      comboCount: 1,
    });

    // Hero 1 (RED) should attack, hero 2 (BLUE) has no gems
    expect(result.attacks.length).toBe(1);
    expect(result.attacks[0].heroId).toBe('hero_1');
    expect(result.attacks[0].damage).toBeGreaterThan(0);
  });

  it('should advance waves when enemies defeated', () => {
    bm.start();

    // Kill the slime directly
    bm.enemies[0].hp = 0;

    const status = bm.checkWaveStatus();
    expect(status).toBe('nextWave');
    expect(bm.currentWave).toBe(1);
    expect(bm.enemies[0].name).toBe('Boss');
  });

  it('should win when last wave cleared', () => {
    bm.start();

    // Go to wave 2
    bm.enemies[0].hp = 0;
    bm.checkWaveStatus();

    // Kill boss
    bm.enemies[0].hp = 0;
    const status = bm.checkWaveStatus();
    expect(status).toBe('win');
    expect(bm.state).toBe('WIN');
  });

  it('should process enemy turns with countdown', () => {
    bm.start();
    const enemy = bm.enemies[0];
    const initialCountdown = enemy.countdown;

    const results = bm.processEnemyTurn();
    // Countdown decremented but not yet zero
    expect(enemy.countdown).toBe(initialCountdown - 1);

    // No attacks yet (countdown was 2, now 1)
    expect(results.length).toBe(0);
  });

  it('should detect party wipe', () => {
    bm.start();

    // Kill all heroes
    for (const hero of bm.heroes) {
      hero.hp = 0;
    }

    const status = bm.checkPartyStatus();
    expect(status).toBe('lose');
    expect(bm.state).toBe('LOSE');
  });

  it('should trigger crit when Math.random < critRate', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.01); // below 0.05 threshold
    bm.start();

    const result = bm.resolveMatches({
      matches: [
        { tiles: [{ id: 0 }, { id: 1 }, { id: 2 }] as any, color: GemColor.RED, type: 'three' as any },
      ],
      chainSteps: [],
      comboMultiplier: 1.0,
      comboCount: 1,
    });

    expect(result.attacks.length).toBe(1);
    expect(result.attacks[0].isCrit).toBe(true);
    // Crit damage = 100 ATK * 1.0 gemMod * 1.0 combo * 1.5 crit * elementMod * 1.0 leader
    // RED vs GREEN enemy → 1.5x element advantage
    // 100 * 1.0 * 1.0 * 1.5 * 1.5 * 1.0 = 225
    expect(result.attacks[0].damage).toBe(225);

    vi.restoreAllMocks();
  });

  it('should not trigger crit when Math.random >= critRate', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.99);
    bm.start();

    const result = bm.resolveMatches({
      matches: [
        { tiles: [{ id: 0 }, { id: 1 }, { id: 2 }] as any, color: GemColor.RED, type: 'three' as any },
      ],
      chainSteps: [],
      comboMultiplier: 1.0,
      comboCount: 1,
    });

    expect(result.attacks.length).toBe(1);
    expect(result.attacks[0].isCrit).toBe(false);

    vi.restoreAllMocks();
  });

  it('should apply Blaze leader skill: RED +20%, BLUE = 1.0', () => {
    const blazeHeroDefs: HeroDef[] = [
      {
        id: 'hero_1', name: 'Blaze', color: GemColor.RED, baseHp: 500, baseAttack: 100, rarity: HeroRarity.UNCOMMON, heroClass: HeroClass.WARRIOR,
        leaderSkill: { name: '火焰之怒', description: 'RED ATK +20%', type: 'atkBoost', color: GemColor.RED, multiplier: 1.2 },
      },
    ];

    const bmLeader = new BattleManager(testLevel, testHeroes, blazeHeroDefs);
    expect(bmLeader.getLeaderBonus(GemColor.RED)).toBe(1.2);
    expect(bmLeader.getLeaderBonus(GemColor.BLUE)).toBe(1.0);
  });

  it('should apply Aqua leader skill: all colors +10%', () => {
    const aquaHeroDefs: HeroDef[] = [
      {
        id: 'hero_2', name: 'Aqua', color: GemColor.BLUE, baseHp: 500, baseAttack: 80, rarity: HeroRarity.UNCOMMON, heroClass: HeroClass.TANK,
        leaderSkill: { name: '水流護佑', description: 'All ATK +10%', type: 'atkBoost', multiplier: 1.1 },
      },
    ];

    const bmLeader = new BattleManager(testLevel, testHeroes, aquaHeroDefs);
    expect(bmLeader.getLeaderBonus(GemColor.RED)).toBe(1.1);
    expect(bmLeader.getLeaderBonus(GemColor.BLUE)).toBe(1.1);
    expect(bmLeader.getLeaderBonus(GemColor.GREEN)).toBe(1.1);
  });

  it('should heal all alive heroes when HEART >= 3', () => {
    const heroes = testHeroes.map((h) => ({ ...h, hp: 300 }));
    const bmHeal = new BattleManager(testLevel, heroes);
    bmHeal.start();

    const result = bmHeal.resolveMatches({
      matches: [
        { tiles: [{ id: 0 }, { id: 1 }, { id: 2 }] as any, color: GemColor.HEART, type: 'three' as any },
      ],
      chainSteps: [],
      comboMultiplier: 1.0,
      comboCount: 1,
    });

    expect(result.heal).toEqual({ amount: 150, gemCount: 3 });
    for (const hero of bmHeal.aliveHeroes) {
      expect(hero.hp).toBe(450); // 300 + 150
    }
  });

  it('should not heal when HEART < 3', () => {
    const heroes = testHeroes.map((h) => ({ ...h, hp: 300 }));
    const bmHeal = new BattleManager(testLevel, heroes);
    bmHeal.start();

    const result = bmHeal.resolveMatches({
      matches: [
        { tiles: [{ id: 0 }, { id: 1 }] as any, color: GemColor.HEART, type: 'three' as any },
      ],
      chainSteps: [],
      comboMultiplier: 1.0,
      comboCount: 1,
    });

    expect(result.heal).toBeNull();
    for (const hero of bmHeal.aliveHeroes) {
      expect(hero.hp).toBe(300); // unchanged
    }
  });

  it('should cap heal at maxHp', () => {
    const heroes = testHeroes.map((h) => ({ ...h, hp: 480, maxHp: 500 }));
    const bmHeal = new BattleManager(testLevel, heroes);
    bmHeal.start();

    const result = bmHeal.resolveMatches({
      matches: [
        { tiles: [{ id: 0 }, { id: 1 }, { id: 2 }] as any, color: GemColor.HEART, type: 'three' as any },
      ],
      chainSteps: [],
      comboMultiplier: 1.0,
      comboCount: 1,
    });

    expect(result.heal).toEqual({ amount: 150, gemCount: 3 });
    for (const hero of bmHeal.aliveHeroes) {
      expect(hero.hp).toBe(500); // capped at maxHp, not 480+150=630
    }
  });

  it('should apply hpBoost leader skill: all heroes maxHp/hp ×1.2', () => {
    const hpBoostDefs: HeroDef[] = [
      {
        id: 'hero_blue2', name: '冰盾', color: GemColor.BLUE, baseHp: 950, baseAttack: 90, rarity: HeroRarity.EPIC, heroClass: HeroClass.TANK,
        leaderSkill: { name: '冰盾守護', description: '全隊 HP +20%', type: 'hpBoost', multiplier: 1.2 },
      },
    ];

    const heroes = testHeroes.map((h) => ({ ...h }));
    const bmHp = new BattleManager(testLevel, heroes, hpBoostDefs);

    // hero_1: 500 * 1.2 = 600, hero_2: 500 * 1.2 = 600
    expect(bmHp.heroes[0].maxHp).toBe(600);
    expect(bmHp.heroes[0].hp).toBe(600);
    expect(bmHp.heroes[1].maxHp).toBe(600);
    expect(bmHp.heroes[1].hp).toBe(600);
  });

  it('should apply healBoost leader skill: heal amount multiplied', () => {
    const healBoostDefs: HeroDef[] = [
      {
        id: 'hero_heart', name: '月華', color: GemColor.HEART, baseHp: 1000, baseAttack: 70, rarity: HeroRarity.RARE, heroClass: HeroClass.HEALER,
        leaderSkill: { name: '生命祝福', description: '治療效果 +30%', type: 'healBoost', multiplier: 1.3 },
      },
    ];

    const heroes = testHeroes.map((h) => ({ ...h, hp: 300 }));
    const bmHealBoost = new BattleManager(testLevel, heroes, healBoostDefs);
    bmHealBoost.start();

    const result = bmHealBoost.resolveMatches({
      matches: [
        { tiles: [{ id: 0 }, { id: 1 }, { id: 2 }] as any, color: GemColor.HEART, type: 'three' as any },
      ],
      chainSteps: [],
      comboMultiplier: 1.0,
      comboCount: 1,
    });

    // 3 * 50 * 1.3 = 195
    expect(result.heal).toEqual({ amount: 195, gemCount: 3 });
    for (const hero of bmHealBoost.aliveHeroes) {
      expect(hero.hp).toBe(495); // 300 + 195
    }
  });

  it('should work with a 5-hero party', () => {
    const fiveHeroes: BattleHero[] = [
      { id: 'h1', name: 'H1', color: GemColor.RED, hp: 500, maxHp: 500, attack: 100, critRate: CRIT_RATE_BASE, critMultiplier: CRIT_MULTIPLIER_DEFAULT },
      { id: 'h2', name: 'H2', color: GemColor.BLUE, hp: 500, maxHp: 500, attack: 80, critRate: CRIT_RATE_BASE, critMultiplier: CRIT_MULTIPLIER_DEFAULT },
      { id: 'h3', name: 'H3', color: GemColor.GREEN, hp: 500, maxHp: 500, attack: 90, critRate: CRIT_RATE_BASE, critMultiplier: CRIT_MULTIPLIER_DEFAULT },
      { id: 'h4', name: 'H4', color: GemColor.YELLOW, hp: 500, maxHp: 500, attack: 110, critRate: CRIT_RATE_BASE, critMultiplier: CRIT_MULTIPLIER_DEFAULT },
      { id: 'h5', name: 'H5', color: GemColor.PURPLE, hp: 500, maxHp: 500, attack: 120, critRate: CRIT_RATE_BASE, critMultiplier: CRIT_MULTIPLIER_DEFAULT },
    ];

    const bm5 = new BattleManager(testLevel, fiveHeroes);
    bm5.start();
    expect(bm5.heroes).toHaveLength(5);
    expect(bm5.aliveHeroes).toHaveLength(5);

    // All 5 heroes alive, enemy turn targets random alive hero
    bm5.processEnemyTurn();
    expect(bm5.heroes).toHaveLength(5);
  });

  it('should not apply hpBoost to healBoost leader and vice versa', () => {
    // healBoost leader should NOT affect HP
    const healBoostDefs: HeroDef[] = [
      {
        id: 'hero_heart', name: '月華', color: GemColor.HEART, baseHp: 1000, baseAttack: 70, rarity: HeroRarity.RARE, heroClass: HeroClass.HEALER,
        leaderSkill: { name: '生命祝福', description: '治療效果 +30%', type: 'healBoost', multiplier: 1.3 },
      },
    ];

    const heroes = testHeroes.map((h) => ({ ...h }));
    const bmCheck = new BattleManager(testLevel, heroes, healBoostDefs);
    // HP should remain unchanged (not multiplied by 1.3)
    expect(bmCheck.heroes[0].maxHp).toBe(500);
    expect(bmCheck.heroes[0].hp).toBe(500);
  });
});
