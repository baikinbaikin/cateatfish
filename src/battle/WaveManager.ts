import { GemColor } from '../constants';

export interface EnemyDef {
  id: string;
  name: string;
  hp: number;
  attack: number;
  color: GemColor;
  countdown: number;
  isBoss?: boolean;
}

export interface WaveDef {
  enemies: EnemyDef[];
}

export interface LevelDef {
  id: number;
  name: string;
  waves: WaveDef[];
  diagonalMode?: boolean;
  timeLimitSec: number;
  zone?: string;
  goldReward?: number;
  expReward?: number;
  suggestedLevel?: number;
}

export class WaveManager {
  private level: LevelDef;
  private _currentWave: number = 0;

  constructor(level: LevelDef) {
    this.level = level;
  }

  get currentWaveIndex(): number {
    return this._currentWave;
  }

  get totalWaves(): number {
    return this.level.waves.length;
  }

  get isLastWave(): boolean {
    return this._currentWave >= this.level.waves.length - 1;
  }

  getCurrentWave(): WaveDef | null {
    return this.level.waves[this._currentWave] ?? null;
  }

  advanceWave(): boolean {
    if (this.isLastWave) return false;
    this._currentWave++;
    return true;
  }

  reset(): void {
    this._currentWave = 0;
  }
}
