import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from './constants';
import { BootScene } from './scenes/BootScene';
import { MainCityScene } from './scenes/MainCityScene';
import { LevelSelectScene } from './scenes/LevelSelectScene';
import { TeamSelectScene } from './scenes/TeamSelectScene';
import { BattleScene } from './scenes/BattleScene';
import { BattleResultScene } from './scenes/BattleResultScene';
import { HeroDetailScene } from './scenes/HeroDetailScene';

export const gameConfig: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  parent: 'game-container',
  backgroundColor: '#1a1a2e',
  pixelArt: true,
  roundPixels: true,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [BootScene, MainCityScene, LevelSelectScene, TeamSelectScene, HeroDetailScene, BattleScene, BattleResultScene],
};
