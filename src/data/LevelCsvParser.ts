import { LevelDef, WaveDef, EnemyDef } from '../battle/WaveManager';
import { ENEMY_DATABASE } from './EnemyDatabase';

/**
 * Parse CSV text into LevelDef[].
 *
 * Expected CSV columns:
 *   id,name,zone,timeLimitSec,diagonalMode,goldReward,expReward,suggestedLevel,wave1,wave2,wave3,wave4
 *
 * Wave format: "enemy_id:count" separated by "|". Empty = no wave.
 */
export function parseLevelCsv(csvText: string): LevelDef[] {
  const lines = csvText
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length < 2) return [];

  // Skip header row
  const dataLines = lines.slice(1);
  const levels: LevelDef[] = [];

  for (const line of dataLines) {
    const cols = line.split(',');
    if (cols.length < 8) continue;

    const id = parseInt(cols[0], 10);
    const name = cols[1];
    const zone = cols[2];
    const timeLimitSec = parseInt(cols[3], 10);
    const diagonalMode = cols[4].toLowerCase() === 'true';
    const goldReward = parseInt(cols[5], 10);
    const expReward = parseInt(cols[6], 10);
    const suggestedLevel = parseInt(cols[7], 10);

    // Parse waves (columns 8..11)
    const waves: WaveDef[] = [];
    for (let i = 8; i <= 11 && i < cols.length; i++) {
      const waveStr = cols[i].trim();
      if (!waveStr) continue;

      const enemies: EnemyDef[] = [];
      const entries = waveStr.split('|');
      for (const entry of entries) {
        const [enemyId, countStr] = entry.split(':');
        const count = parseInt(countStr, 10) || 1;
        const def = ENEMY_DATABASE[enemyId];
        if (!def) {
          console.warn(`[LevelCsvParser] Unknown enemy: "${enemyId}" in level ${id}`);
          continue;
        }
        for (let c = 0; c < count; c++) {
          enemies.push({ ...def });
        }
      }

      if (enemies.length > 0) {
        waves.push({ enemies });
      }
    }

    if (waves.length > 0) {
      levels.push({
        id,
        name,
        zone,
        timeLimitSec,
        diagonalMode: diagonalMode || undefined,
        goldReward,
        expReward,
        suggestedLevel,
        waves,
      });
    }
  }

  return levels;
}
