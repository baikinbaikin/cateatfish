import { describe, it, expect, beforeEach } from 'vitest';
import { BattleManager, BattleHero } from '../BattleManager';
import { LevelDef } from '../WaveManager';
import { GemColor } from '../../constants';

const testLevel: LevelDef = {
  id: 1,
  name: 'Test Level',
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
  { id: 'hero_1', name: 'Fire', color: GemColor.RED, hp: 500, maxHp: 500, attack: 100 },
  { id: 'hero_2', name: 'Water', color: GemColor.BLUE, hp: 500, maxHp: 500, attack: 80 },
];

describe('BattleManager', () => {
  let bm: BattleManager;

  beforeEach(() => {
    bm = new BattleManager(testLevel, testHeroes);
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

    const results = bm.resolveMatches({
      matches: [
        { tiles: [{ id: 0 }, { id: 1 }, { id: 2 }] as any, color: GemColor.RED, type: 'three' as any },
      ],
      chainSteps: [],
      comboMultiplier: 1.0,
      comboCount: 1,
    });

    // Hero 1 (RED) should attack, hero 2 (BLUE) has no gems
    expect(results.length).toBe(1);
    expect(results[0].heroId).toBe('hero_1');
    expect(results[0].damage).toBeGreaterThan(0);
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
});
