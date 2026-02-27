import { GemColor, DIAGONAL_ENEMY_MULTIPLIER } from '../constants';
import { MatchGroup } from '../match3/MatchDetector';
import { ChainStep } from '../match3/Board';
import { calculateDamage } from './DamageCalculator';
import { decrementCountdowns, getAttackingEnemies, resetCountdown } from './EnemyAI';
import { WaveManager, LevelDef, EnemyDef } from './WaveManager';
import { EventBus } from '../utils/EventBus';
import { LeaderSkill, HeroDef } from '../data/HeroDatabase';

export interface BattleHero {
  id: string;
  name: string;
  color: GemColor;
  hp: number;
  maxHp: number;
  attack: number;
  critRate: number;
  critMultiplier: number;
}

export interface BattleEnemy {
  id: string;
  name: string;
  color: GemColor;
  hp: number;
  maxHp: number;
  attack: number;
  countdown: number;
  maxCountdown: number;
  isBoss: boolean;
}

export type BattleState = 'INIT' | 'PLAYER' | 'RESOLVE' | 'ATTACK' | 'ENEMY' | 'CHECK' | 'WIN' | 'LOSE';

export interface MatchResolveData {
  matches: MatchGroup[];
  chainSteps: ChainStep[];
  comboMultiplier: number;
  comboCount: number;
}

export interface AttackResult {
  heroId: string;
  targetId: string;
  damage: number;
  isCrit: boolean;
  isAdvantage: boolean;
  isDisadvantage: boolean;
  targetKilled: boolean;
}

export interface EnemyAttackResult {
  enemyId: string;
  targetId: string;
  damage: number;
  targetKilled: boolean;
}

export interface HealResult {
  amount: number;    // per-hero heal amount
  gemCount: number;  // HEART gem count
}

export interface ResolveResult {
  attacks: AttackResult[];
  heal: HealResult | null;
}

export class BattleManager {
  private _state: BattleState = 'INIT';
  private _heroes: BattleHero[] = [];
  private _enemies: BattleEnemy[] = [];
  private waveManager: WaveManager;
  private diagonalMode: boolean;
  private leaderSkill: LeaderSkill | undefined;

  constructor(level: LevelDef, heroes: BattleHero[], heroDefs?: HeroDef[]) {
    this._heroes = heroes;
    this.waveManager = new WaveManager(level);
    this.diagonalMode = level.diagonalMode ?? false;
    // Leader = first hero; look up from heroDefs if provided
    if (heroDefs && heroDefs.length > 0) {
      this.leaderSkill = heroDefs[0].leaderSkill;
    }

    // hpBoost: multiply all heroes' maxHp & hp at start
    if (this.leaderSkill?.type === 'hpBoost') {
      for (const hero of this._heroes) {
        hero.maxHp = Math.round(hero.maxHp * this.leaderSkill.multiplier);
        hero.hp = hero.maxHp;
      }
    }
  }

  get state(): BattleState {
    return this._state;
  }

  get heroes(): BattleHero[] {
    return this._heroes;
  }

  get enemies(): BattleEnemy[] {
    return this._enemies;
  }

  get aliveHeroes(): BattleHero[] {
    return this._heroes.filter((h) => h.hp > 0);
  }

  get aliveEnemies(): BattleEnemy[] {
    return this._enemies.filter((e) => e.hp > 0);
  }

  get currentWave(): number {
    return this.waveManager.currentWaveIndex;
  }

  get totalWaves(): number {
    return this.waveManager.totalWaves;
  }

  /** Get leader bonus multiplier for a hero's color. */
  getLeaderBonus(heroColor: GemColor): number {
    if (!this.leaderSkill) return 1.0;
    if (this.leaderSkill.type !== 'atkBoost') return 1.0;
    // undefined color = all colors match
    if (this.leaderSkill.color === undefined || this.leaderSkill.color === heroColor) {
      return this.leaderSkill.multiplier;
    }
    return 1.0;
  }

  /** Initialize first wave. */
  start(): void {
    this._state = 'INIT';
    this.spawnCurrentWave();
    this._state = 'PLAYER';
    EventBus.emit('battleStateChange', this._state);
  }

  private spawnCurrentWave(): void {
    const wave = this.waveManager.getCurrentWave();
    if (!wave) return;

    const mult = this.diagonalMode ? DIAGONAL_ENEMY_MULTIPLIER : 1;
    this._enemies = wave.enemies.map((def: EnemyDef) => {
      const hp = Math.round(def.hp * mult);
      const attack = Math.round(def.attack * mult);
      return {
        id: `${def.id}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: def.name,
        color: def.color,
        hp,
        maxHp: hp,
        attack,
        countdown: def.countdown,
        maxCountdown: def.countdown,
        isBoss: def.isBoss ?? false,
      };
    });

    EventBus.emit('waveStart', {
      wave: this.waveManager.currentWaveIndex,
      total: this.waveManager.totalWaves,
      enemies: this._enemies,
    });
  }

  /** Process match results → hero attacks + healing. */
  resolveMatches(data: MatchResolveData): ResolveResult {
    this._state = 'RESOLVE';
    EventBus.emit('battleStateChange', this._state);

    // Group matches by color
    const colorCounts = new Map<GemColor, number>();
    for (const match of data.matches) {
      const prev = colorCounts.get(match.color) ?? 0;
      colorCounts.set(match.color, prev + match.tiles.length);
    }
    // Also count chain matches
    for (const step of data.chainSteps) {
      for (const match of step.matches) {
        const prev = colorCounts.get(match.color) ?? 0;
        colorCounts.set(match.color, prev + match.tiles.length);
      }
    }

    // Heroes attack based on their color
    const results: AttackResult[] = [];
    this._state = 'ATTACK';
    EventBus.emit('battleStateChange', this._state);

    for (const hero of this.aliveHeroes) {
      const gemCount = colorCounts.get(hero.color) ?? 0;
      if (gemCount < 3) continue;

      // Find target (first alive enemy)
      const target = this.aliveEnemies[0];
      if (!target) break;

      // Crit roll
      const isCrit = Math.random() < hero.critRate;
      const critMultiplier = isCrit ? hero.critMultiplier : 1.0;

      const dmgResult = calculateDamage({
        heroAttack: hero.attack,
        gemCount,
        comboMultiplier: data.comboMultiplier,
        critMultiplier,
        attackColor: hero.color,
        defenseColor: target.color,
        leaderBonus: this.getLeaderBonus(hero.color),
      });

      target.hp = Math.max(0, target.hp - dmgResult.finalDamage);

      const result: AttackResult = {
        heroId: hero.id,
        targetId: target.id,
        damage: dmgResult.finalDamage,
        isCrit: dmgResult.isCrit,
        isAdvantage: dmgResult.isAdvantage,
        isDisadvantage: dmgResult.isDisadvantage,
        targetKilled: target.hp <= 0,
      };

      results.push(result);
      EventBus.emit('heroAttack', result);
    }

    // Handle heart gems (healing)
    let heal: HealResult | null = null;
    const heartGems = colorCounts.get(GemColor.HEART) ?? 0;
    if (heartGems >= 3) {
      const healMult = this.leaderSkill?.type === 'healBoost' ? this.leaderSkill.multiplier : 1.0;
      const healAmount = Math.round(heartGems * 50 * healMult);
      for (const hero of this.aliveHeroes) {
        hero.hp = Math.min(hero.maxHp, hero.hp + healAmount);
      }
      heal = { amount: healAmount, gemCount: heartGems };
      EventBus.emit('partyHeal', heal);
    }

    return { attacks: results, heal };
  }

  /** Check if wave/battle is won. Returns true if battle continues. */
  checkWaveStatus(): 'continue' | 'nextWave' | 'win' {
    this._state = 'CHECK';

    if (this.aliveEnemies.length > 0) return 'continue';

    // All enemies dead
    if (this.waveManager.isLastWave) {
      this._state = 'WIN';
      EventBus.emit('battleStateChange', 'WIN');
      return 'win';
    }

    // Advance to next wave
    this.waveManager.advanceWave();
    this.spawnCurrentWave();
    return 'nextWave';
  }

  /** Enemy turn: decrement countdowns + attack. */
  processEnemyTurn(): EnemyAttackResult[] {
    this._state = 'ENEMY';
    EventBus.emit('battleStateChange', this._state);

    decrementCountdowns(this._enemies);

    const attackers = getAttackingEnemies(this._enemies);
    const results: EnemyAttackResult[] = [];

    for (const enemy of attackers) {
      // Target random alive hero
      const alive = this.aliveHeroes;
      if (alive.length === 0) break;

      const target = alive[Math.floor(Math.random() * alive.length)];
      target.hp = Math.max(0, target.hp - enemy.attack);

      const result: EnemyAttackResult = {
        enemyId: enemy.id,
        targetId: target.id,
        damage: enemy.attack,
        targetKilled: target.hp <= 0,
      };

      results.push(result);
      EventBus.emit('enemyAttack', result);
      resetCountdown(enemy);
    }

    return results;
  }

  /** Check if party is wiped. */
  checkPartyStatus(): 'continue' | 'lose' {
    if (this.aliveHeroes.length === 0) {
      this._state = 'LOSE';
      EventBus.emit('battleStateChange', 'LOSE');
      return 'lose';
    }

    this._state = 'PLAYER';
    EventBus.emit('battleStateChange', 'PLAYER');
    return 'continue';
  }
}
