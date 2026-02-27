import { GemColor } from '../constants';
import { EnemyDef } from '../battle/WaveManager';

export const ENEMY_DATABASE: Record<string, Omit<EnemyDef, 'id'> & { id: string }> = {
  slime_green: {
    id: 'slime_green',
    name: 'Green Slime',
    hp: 300,
    attack: 80,
    color: GemColor.GREEN,
    countdown: 3,
  },
  slime_blue: {
    id: 'slime_blue',
    name: 'Blue Slime',
    hp: 350,
    attack: 90,
    color: GemColor.BLUE,
    countdown: 3,
  },
  wolf_red: {
    id: 'wolf_red',
    name: 'Fire Wolf',
    hp: 500,
    attack: 120,
    color: GemColor.RED,
    countdown: 2,
  },
  wolf_purple: {
    id: 'wolf_purple',
    name: 'Shadow Wolf',
    hp: 550,
    attack: 130,
    color: GemColor.PURPLE,
    countdown: 3,
  },
  golem_yellow: {
    id: 'golem_yellow',
    name: 'Stone Golem',
    hp: 1200,
    attack: 200,
    color: GemColor.YELLOW,
    countdown: 5,
    isBoss: true,
  },
  dragon_red: {
    id: 'dragon_red',
    name: 'Fire Dragon',
    hp: 2000,
    attack: 300,
    color: GemColor.RED,
    countdown: 4,
    isBoss: true,
  },
};
