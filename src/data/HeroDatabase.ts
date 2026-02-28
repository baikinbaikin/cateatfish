import { GemColor } from '../constants';

export enum HeroRarity { COMMON, UNCOMMON, RARE, EPIC, LEGENDARY }
export enum HeroClass  { WARRIOR, MAGE, TANK, HEALER, RANGER, NOMAD }

export const RARITY_MULTIPLIER: Record<HeroRarity, number> = {
  [HeroRarity.COMMON]: 1.0,
  [HeroRarity.UNCOMMON]: 1.2,
  [HeroRarity.RARE]: 1.5,
  [HeroRarity.EPIC]: 2.0,
  [HeroRarity.LEGENDARY]: 2.5,
};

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
  baseHp: number;
  baseAttack: number;
  critRate?: number;
  critMultiplier?: number;
  leaderSkill?: LeaderSkill;
  rarity: HeroRarity;
  heroClass: HeroClass;
}

export const HERO_DATABASE: HeroDef[] = [
  {
    id: 'hero_fire',
    name: '橘醬',
    color: GemColor.RED,
    baseHp: 800,
    baseAttack: 120,
    rarity: HeroRarity.UNCOMMON,
    heroClass: HeroClass.WARRIOR,
    leaderSkill: {
      name: '橘貓怒火',
      description: '紅色夥伴 ATK +20%',
      type: 'atkBoost',
      color: GemColor.RED,
      multiplier: 1.2,
    },
  },
  {
    id: 'hero_water',
    name: '小藍',
    color: GemColor.BLUE,
    baseHp: 900,
    baseAttack: 100,
    rarity: HeroRarity.UNCOMMON,
    heroClass: HeroClass.TANK,
    leaderSkill: {
      name: '優雅護盾',
      description: '全隊 ATK +10%',
      type: 'atkBoost',
      multiplier: 1.1,
    },
  },
  {
    id: 'hero_nature',
    name: '虎斑',
    color: GemColor.GREEN,
    baseHp: 850,
    baseAttack: 110,
    rarity: HeroRarity.UNCOMMON,
    heroClass: HeroClass.RANGER,
    leaderSkill: {
      name: '叢林本能',
      description: '綠色夥伴 ATK +25%',
      type: 'atkBoost',
      color: GemColor.GREEN,
      multiplier: 1.25,
    },
  },
  {
    id: 'hero_yellow',
    name: '布丁',
    color: GemColor.YELLOW,
    baseHp: 750,
    baseAttack: 130,
    rarity: HeroRarity.RARE,
    heroClass: HeroClass.MAGE,
    leaderSkill: {
      name: '靜電毛球',
      description: '黃色夥伴 ATK +25%',
      type: 'atkBoost',
      color: GemColor.YELLOW,
      multiplier: 1.25,
    },
  },
  {
    id: 'hero_purple',
    name: '小黑',
    color: GemColor.PURPLE,
    baseHp: 700,
    baseAttack: 140,
    rarity: HeroRarity.RARE,
    heroClass: HeroClass.RANGER,
    leaderSkill: {
      name: '暗夜獵手',
      description: '紫色夥伴 ATK +25%',
      type: 'atkBoost',
      color: GemColor.PURPLE,
      multiplier: 1.25,
    },
  },
  {
    id: 'hero_heart',
    name: '雪球',
    color: GemColor.HEART,
    baseHp: 1000,
    baseAttack: 70,
    rarity: HeroRarity.RARE,
    heroClass: HeroClass.HEALER,
    leaderSkill: {
      name: '呼嚕治療',
      description: '治療效果 +30%',
      type: 'healBoost',
      multiplier: 1.3,
    },
  },
  {
    id: 'hero_fire2',
    name: '三花',
    color: GemColor.RED,
    baseHp: 650,
    baseAttack: 150,
    rarity: HeroRarity.EPIC,
    heroClass: HeroClass.MAGE,
    leaderSkill: {
      name: '三色爆擊',
      description: '全隊 ATK +15%',
      type: 'atkBoost',
      multiplier: 1.15,
    },
  },
  {
    id: 'hero_blue2',
    name: '賓士',
    color: GemColor.BLUE,
    baseHp: 950,
    baseAttack: 90,
    rarity: HeroRarity.EPIC,
    heroClass: HeroClass.TANK,
    leaderSkill: {
      name: '紳士防禦',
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
