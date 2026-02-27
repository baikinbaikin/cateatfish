import { DEFAULT_MUSIC_VOLUME, DEFAULT_SFX_VOLUME } from '../constants';

export interface GameStateData {
  gold: number;
  unlockedLevels: number; // highest unlocked level ID
  levelStars: Record<number, number>; // levelId -> stars (0-3)
  heroIds: string[];
  selectedPartyIds: string[]; // ordered party (slot 0 = leader)
  version: string;
  musicVolume: number;  // 0.0~1.0
  sfxVolume: number;    // 0.0~1.0
}

const INITIAL_STATE: GameStateData = {
  gold: 0,
  unlockedLevels: 1,
  levelStars: {},
  heroIds: ['hero_fire', 'hero_water', 'hero_nature'],
  selectedPartyIds: ['hero_fire', 'hero_water', 'hero_nature'],
  version: '0.5.0',
  musicVolume: DEFAULT_MUSIC_VOLUME,
  sfxVolume: DEFAULT_SFX_VOLUME,
};

class GameStateManager {
  private _state: GameStateData;

  constructor() {
    this._state = { ...INITIAL_STATE };
  }

  get state(): GameStateData {
    return this._state;
  }

  get gold(): number {
    return this._state.gold;
  }

  get selectedPartyIds(): string[] {
    return this._state.selectedPartyIds;
  }

  set selectedPartyIds(ids: string[]) {
    this._state.selectedPartyIds = [...ids];
  }

  get musicVolume(): number {
    return this._state.musicVolume;
  }

  set musicVolume(v: number) {
    this._state.musicVolume = Math.max(0, Math.min(1, v));
  }

  get sfxVolume(): number {
    return this._state.sfxVolume;
  }

  set sfxVolume(v: number) {
    this._state.sfxVolume = Math.max(0, Math.min(1, v));
  }

  addGold(amount: number): void {
    this._state.gold += amount;
  }

  isLevelUnlocked(levelId: number): boolean {
    return levelId <= this._state.unlockedLevels;
  }

  getLevelStars(levelId: number): number {
    return this._state.levelStars[levelId] ?? 0;
  }

  completeLevelWithStars(levelId: number, stars: number): void {
    const current = this._state.levelStars[levelId] ?? 0;
    if (stars > current) {
      this._state.levelStars[levelId] = stars;
    }

    // Unlock next level
    if (levelId >= this._state.unlockedLevels) {
      this._state.unlockedLevels = levelId + 1;
    }
  }

  loadState(data: GameStateData): void {
    this._state = { ...data };
  }

  reset(): void {
    this._state = { ...INITIAL_STATE };
  }

  toJSON(): GameStateData {
    return { ...this._state };
  }
}

export const GameState = new GameStateManager();
