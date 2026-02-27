import { LevelDef } from '../battle/WaveManager';
import { parseLevelCsv } from './LevelCsvParser';
import csvText from '../../data/levels.csv?raw';

export const LEVEL_DATABASE: LevelDef[] = parseLevelCsv(csvText);

export function getLevelDef(levelId: number): LevelDef | undefined {
  return LEVEL_DATABASE.find((l) => l.id === levelId);
}
