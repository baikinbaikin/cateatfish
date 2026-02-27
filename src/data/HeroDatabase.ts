import { GemColor } from '../constants';

export interface LeaderSkill {
  name: string;
  description: string;
  type: 'atkBoost' | 'healBoost' | 'hpBoost';
  color?: GemColor;       // undefined = all colors (atkBoost only)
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
    name: '赤炎',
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
    name: '碧浪',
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
    name: '蒼棘',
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
  {
    id: 'hero_yellow',
    name: '雷光',
    color: GemColor.YELLOW,
    hp: 750,
    attack: 130,
    leaderSkill: {
      name: '雷霆之力',
      description: '黃色英雄 ATK +25%',
      type: 'atkBoost',
      color: GemColor.YELLOW,
      multiplier: 1.25,
    },
  },
  {
    id: 'hero_purple',
    name: '夜影',
    color: GemColor.PURPLE,
    hp: 700,
    attack: 140,
    leaderSkill: {
      name: '暗影之刃',
      description: '紫色英雄 ATK +25%',
      type: 'atkBoost',
      color: GemColor.PURPLE,
      multiplier: 1.25,
    },
  },
  {
    id: 'hero_heart',
    name: '月華',
    color: GemColor.HEART,
    hp: 1000,
    attack: 70,
    leaderSkill: {
      name: '生命祝福',
      description: '治療效果 +30%',
      type: 'healBoost',
      multiplier: 1.3,
    },
  },
  {
    id: 'hero_fire2',
    name: '焱狂',
    color: GemColor.RED,
    hp: 650,
    attack: 150,
    leaderSkill: {
      name: '焦熱打擊',
      description: '全隊 ATK +15%',
      type: 'atkBoost',
      multiplier: 1.15,
    },
  },
  {
    id: 'hero_blue2',
    name: '冰盾',
    color: GemColor.BLUE,
    hp: 950,
    attack: 90,
    leaderSkill: {
      name: '冰盾守護',
      description: '全隊 HP +20%',
      type: 'hpBoost',
      multiplier: 1.2,
    },
  },
];

/** Look up a hero definition by ID. Returns undefined if not found. */
export function getHeroDef(id: string): HeroDef | undefined {
  return HERO_DATABASE.find((h) => h.id === id);
}
