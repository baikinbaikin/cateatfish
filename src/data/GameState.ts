export interface GameStateData {
  gold: number;
  unlockedLevels: number; // highest unlocked level ID
  levelStars: Record<number, number>; // levelId -> stars (0-3)
  heroIds: string[];
  version: string;
}

const INITIAL_STATE: GameStateData = {
  gold: 0,
  unlockedLevels: 1,
  levelStars: {},
  heroIds: ['hero_fire', 'hero_water', 'hero_nature'],
  version: '0.5.0',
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
