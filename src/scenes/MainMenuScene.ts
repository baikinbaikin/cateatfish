import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, VERSION } from '../constants';

export class MainMenuScene extends Phaser.Scene {
  constructor() {
    super({ key: 'MainMenuScene' });
  }

  create(): void {
    // Title
    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 3, 'MATCH LAND', {
      fontSize: '32px',
      color: '#ffffff',
      fontFamily: 'monospace',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    // Subtitle
    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 3 + 40, 'Pixel Match-3 RPG', {
      fontSize: '12px',
      color: '#aaaaaa',
      fontFamily: 'monospace',
    }).setOrigin(0.5);

    // Start button
    const startBtn = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 40, '[ START ]', {
      fontSize: '20px',
      color: '#ffcc00',
      fontFamily: 'monospace',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    startBtn.on('pointerover', () => startBtn.setColor('#ffffff'));
    startBtn.on('pointerout', () => startBtn.setColor('#ffcc00'));
    startBtn.on('pointerdown', () => {
      this.scene.start('LevelSelectScene');
    });

    // Version
    this.add.text(4, GAME_HEIGHT - 16, `v${VERSION}`, {
      fontSize: '10px',
      color: '#666666',
      fontFamily: 'monospace',
    });
  }
}
