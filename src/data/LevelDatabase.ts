import { LevelDef } from '../battle/WaveManager';
import { ENEMY_DATABASE } from './EnemyDatabase';

function e(id: string) {
  const def = ENEMY_DATABASE[id];
  if (!def) throw new Error(`Unknown enemy: ${id}`);
  return { ...def };
}

export const LEVEL_DATABASE: LevelDef[] = [
  // Level 1: Easy - Green slimes
  {
    id: 1,
    name: 'Slime Forest',
    timeLimitSec: 60,
    waves: [
      { enemies: [e('slime_green'), e('slime_green')] },
      { enemies: [e('slime_green'), e('slime_blue')] },
    ],
  },
  // Level 2: Medium - Wolves
  {
    id: 2,
    name: 'Wolf Den',
    timeLimitSec: 90,
    waves: [
      { enemies: [e('slime_blue'), e('slime_green')] },
      { enemies: [e('wolf_red'), e('wolf_purple')] },
      { enemies: [e('golem_yellow')] },
    ],
  },
  // Level 3: Hard - Dragon boss (diagonal mode)
  {
    id: 3,
    name: 'Dragon Peak',
    diagonalMode: true,
    timeLimitSec: 120,
    waves: [
      { enemies: [e('wolf_red'), e('wolf_red')] },
      { enemies: [e('wolf_purple'), e('slime_blue'), e('wolf_red')] },
      { enemies: [e('dragon_red')] },
    ],
  },
];

export function getLevelDef(levelId: number): LevelDef | undefined {
  return LEVEL_DATABASE.find((l) => l.id === levelId);
}
