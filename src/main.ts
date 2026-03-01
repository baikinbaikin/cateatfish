import Phaser from 'phaser';
import { gameConfig } from './config';
import { AudioManager } from './audio/AudioManager';

const game = new Phaser.Game(gameConfig);

if (import.meta.env.DEV) {
  (window as any).phaserGame = game;
  (window as any).__audioManager = AudioManager;
}
