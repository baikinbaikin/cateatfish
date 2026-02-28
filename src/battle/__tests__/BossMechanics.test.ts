import { describe, it, expect, beforeEach, vi } from 'vitest';
import { BattleManager, BattleHero } from '../BattleManager';
import { LevelDef } from '../WaveManager';
import { GemColor, CRIT_RATE_BASE, CRIT_MULTIPLIER_DEFAULT } from '../../constants';
import { MatchType } from '../../match3/MatchDetector';

const bossLevel: LevelDef = {
  id: 99,
  name: 'Boss Test',
  timeLimitSec: 120,
  waves: [
    {
      enemies: [
        { id: 'slime_1', name: 'Slime', hp: 100, attack: 50, color: GemColor.GREEN, countdown: 3 },
        { id: 'boss_1', name: 'Big Boss', hp: 1000, attack: 200, color: GemColor.RED, countdown: 5, isBoss: true },
      ],
    },
  ],
};

const testHeroes: BattleHero[] = [
  { id: 'hero_1', name: 'Fire', color: GemColor.RED, hp: 500, maxHp: 500, attack: 100, critRate: 0, critMultiplier: 1.5 },
  { id: 'hero_2', name: 'Water', color: GemColor.BLUE, hp: 500, maxHp: 500, attack: 80, critRate: 0, critMultiplier: 1.5 },
  { id: 'hero_3', name: 'Nature', color: GemColor.GREEN, hp: 500, maxHp: 500, attack: 90, critRate: 0, critMultiplier: 1.5 },
];

describe('Boss Mechanics — Enrage', () => {
  it('boss should enrage when HP drops below 50%', () => {
    const heroes = testHeroes.map((h) => ({ ...h }));
    const bm = new BattleManager(bossLevel, heroes);
    bm.start();

    const boss = bm.enemies.find((e) => e.isBoss)!;
    expect(boss.enraged).toBe(false);
    const originalAttack = boss.attack;
    const originalMaxCountdown = boss.maxCountdown;

    // Deal damage to drop below 50% (1000 * 0.5 = 500)
    boss.hp = 499;

    // Trigger enrage check via resolveMatches
    bm.resolveMatches({
      matches: [
        { tiles: [{ id: 0 }, { id: 1 }, { id: 2 }] as any, color: GemColor.BLUE, type: MatchType.THREE },
      ],
      chainSteps: [],
      comboMultiplier: 1.0,
      comboCount: 1,
    });

    expect(boss.enraged).toBe(true);
    expect(boss.attack).toBe(Math.round(originalAttack * 1.5));
    expect(boss.maxCountdown).toBe(Math.max(1, originalMaxCountdown - 1));
  });

  it('boss at exactly 50% HP should NOT enrage', () => {
    const heroes = testHeroes.map((h) => ({ ...h }));
    const bm = new BattleManager(bossLevel, heroes);
    bm.start();

    const boss = bm.enemies.find((e) => e.isBoss)!;
    boss.hp = 500; // exactly 50%

    bm.resolveMatches({
      matches: [
        { tiles: [{ id: 0 }, { id: 1 }, { id: 2 }] as any, color: GemColor.BLUE, type: MatchType.THREE },
      ],
      chainSteps: [],
      comboMultiplier: 1.0,
      comboCount: 1,
    });

    expect(boss.enraged).toBe(false);
  });

  it('enrage should NOT trigger twice', () => {
    const heroes = testHeroes.map((h) => ({ ...h }));
    const bm = new BattleManager(bossLevel, heroes);
    bm.start();

    const boss = bm.enemies.find((e) => e.isBoss)!;
    boss.hp = 400; // below 50%

    // First resolve → triggers enrage
    bm.resolveMatches({
      matches: [
        { tiles: [{ id: 0 }, { id: 1 }, { id: 2 }] as any, color: GemColor.BLUE, type: MatchType.THREE },
      ],
      chainSteps: [],
      comboMultiplier: 1.0,
      comboCount: 1,
    });

    expect(boss.enraged).toBe(true);
    const enragedAttack = boss.attack;

    // Second resolve → should NOT double-enrage
    boss.hp = 100;
    bm.resolveMatches({
      matches: [
        { tiles: [{ id: 0 }, { id: 1 }, { id: 2 }] as any, color: GemColor.BLUE, type: MatchType.THREE },
      ],
      chainSteps: [],
      comboMultiplier: 1.0,
      comboCount: 1,
    });

    expect(boss.attack).toBe(enragedAttack); // unchanged
  });

  it('non-boss enemy should NOT enrage even below 50% HP', () => {
    const heroes = testHeroes.map((h) => ({ ...h }));
    const bm = new BattleManager(bossLevel, heroes);
    bm.start();

    const slime = bm.enemies.find((e) => !e.isBoss)!;
    slime.hp = 10; // way below 50%

    bm.resolveMatches({
      matches: [
        { tiles: [{ id: 0 }, { id: 1 }, { id: 2 }] as any, color: GemColor.BLUE, type: MatchType.THREE },
      ],
      chainSteps: [],
      comboMultiplier: 1.0,
      comboCount: 1,
    });

    expect(slime.enraged).toBe(false);
  });
});

describe('Boss Mechanics — Splash Attack', () => {
  it('boss attack should deal splash damage to an additional hero', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.0); // deterministic targeting
    const heroes = testHeroes.map((h) => ({ ...h }));
    const bm = new BattleManager(bossLevel, heroes);
    bm.start();

    const boss = bm.enemies.find((e) => e.isBoss)!;
    boss.countdown = 0; // ready to attack

    // Slime should not attack yet
    const slime = bm.enemies.find((e) => !e.isBoss)!;
    slime.countdown = 99;

    const results = bm.processEnemyTurn();

    // Boss should produce 2 results: main target + splash
    const bossResults = results.filter((r) => r.enemyId === boss.id);
    expect(bossResults.length).toBe(2);

    // Main target: 100% damage
    expect(bossResults[0].damage).toBe(boss.attack);

    // Splash target: 50% damage
    expect(bossResults[1].damage).toBe(Math.round(boss.attack * 0.5));

    // They should target different heroes
    expect(bossResults[0].targetId).not.toBe(bossResults[1].targetId);

    vi.restoreAllMocks();
  });

  it('boss attack with only 1 alive hero should NOT produce splash', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.0);
    const heroes = [
      { id: 'hero_1', name: 'Solo', color: GemColor.RED, hp: 500, maxHp: 500, attack: 100, critRate: 0, critMultiplier: 1.5 },
    ];
    const bm = new BattleManager(bossLevel, heroes);
    bm.start();

    const boss = bm.enemies.find((e) => e.isBoss)!;
    boss.countdown = 0;

    const slime = bm.enemies.find((e) => !e.isBoss)!;
    slime.countdown = 99;

    const results = bm.processEnemyTurn();

    const bossResults = results.filter((r) => r.enemyId === boss.id);
    expect(bossResults.length).toBe(1); // only main hit, no splash
    expect(bossResults[0].damage).toBe(boss.attack);

    vi.restoreAllMocks();
  });

  it('non-boss enemy should NOT deal splash damage', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.0);
    const heroes = testHeroes.map((h) => ({ ...h }));
    const bm = new BattleManager(bossLevel, heroes);
    bm.start();

    const slime = bm.enemies.find((e) => !e.isBoss)!;
    slime.countdown = 0;

    const boss = bm.enemies.find((e) => e.isBoss)!;
    boss.countdown = 99;

    const results = bm.processEnemyTurn();

    // Slime: only 1 attack result
    const slimeResults = results.filter((r) => r.enemyId === slime.id);
    expect(slimeResults.length).toBe(1);

    vi.restoreAllMocks();
  });
});
