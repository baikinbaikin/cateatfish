import { DEFAULT_MUSIC_VOLUME, DEFAULT_SFX_VOLUME, MAX_PARTY_SIZE } from '../constants';
import { GameState, GameStateData } from './GameState';

const SAVE_KEY = 'matchland_save';

export function saveGame(): void {
  try {
    const data = JSON.stringify(GameState.toJSON());
    localStorage.setItem(SAVE_KEY, data);
  } catch {
    console.warn('Failed to save game');
  }
}

function migrateSaveData(data: GameStateData): GameStateData {
  if (data.musicVolume === undefined) data.musicVolume = DEFAULT_MUSIC_VOLUME;
  if (data.sfxVolume === undefined) data.sfxVolume = DEFAULT_SFX_VOLUME;
  if (!data.selectedPartyIds || data.selectedPartyIds.length === 0) {
    data.selectedPartyIds = (data.heroIds ?? []).slice(0, MAX_PARTY_SIZE);
  }
  if (!data.heroInstances) data.heroInstances = {};
  if (data.tutorialCompleted === undefined) data.tutorialCompleted = true; // existing saves = returning player
  return data;
}

export function loadGame(): boolean {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;

    const data: GameStateData = migrateSaveData(JSON.parse(raw));
    GameState.loadState(data);
    return true;
  } catch {
    console.warn('Failed to load save');
    return false;
  }
}

export function deleteSave(): void {
  localStorage.removeItem(SAVE_KEY);
}

export function hasSave(): boolean {
  return localStorage.getItem(SAVE_KEY) !== null;
}
