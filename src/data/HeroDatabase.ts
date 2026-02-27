import { GemColor } from '../constants';

export interface HeroDef {
  id: string;
  name: string;
  color: GemColor;
  hp: number;
  attack: number;
}

export const HERO_DATABASE: HeroDef[] = [
  {
    id: 'hero_fire',
    name: 'Blaze',
    color: GemColor.RED,
    hp: 800,
    attack: 120,
  },
  {
    id: 'hero_water',
    name: 'Aqua',
    color: GemColor.BLUE,
    hp: 900,
    attack: 100,
  },
  {
    id: 'hero_nature',
    name: 'Thorn',
    color: GemColor.GREEN,
    hp: 850,
    attack: 110,
  },
];
