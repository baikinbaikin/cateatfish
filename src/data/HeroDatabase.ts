import { GemColor } from '../constants';

export interface LeaderSkill {
  name: string;
  description: string;
  type: 'atkBoost';
  color?: GemColor;       // undefined = all colors
  multiplier: number;     // e.g. 1.2 = +20%
}

export interface HeroDef {
  id: string;
  name: string;
  color: GemColor;
  hp: number;
  attack: number;
  critRate?: number;
  critMultiplier?: number;
  leaderSkill?: LeaderSkill;
}

export const HERO_DATABASE: HeroDef[] = [
  {
    id: 'hero_fire',
    name: 'Blaze',
    color: GemColor.RED,
    hp: 800,
    attack: 120,
    leaderSkill: {
      name: '火焰之怒',
      description: '紅色英雄 ATK +20%',
      type: 'atkBoost',
      color: GemColor.RED,
      multiplier: 1.2,
    },
  },
  {
    id: 'hero_water',
    name: 'Aqua',
    color: GemColor.BLUE,
    hp: 900,
    attack: 100,
    leaderSkill: {
      name: '水流護佑',
      description: '全隊 ATK +10%',
      type: 'atkBoost',
      multiplier: 1.1,
    },
  },
  {
    id: 'hero_nature',
    name: 'Thorn',
    color: GemColor.GREEN,
    hp: 850,
    attack: 110,
    leaderSkill: {
      name: '自然共鳴',
      description: '綠色英雄 ATK +25%',
      type: 'atkBoost',
      color: GemColor.GREEN,
      multiplier: 1.25,
    },
  },
];
