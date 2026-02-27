import Phaser from 'phaser';
import { GAME_WIDTH } from '../constants';

export class LevelSelectScene extends Phaser.Scene {
  constructor() {
    super({ key: 'LevelSelectScene' });
  }

  create(): void {
    this.add.text(GAME_WIDTH / 2, 60, 'SELECT LEVEL', {
      fontSize: '20px',
      color: '#ffffff',
      fontFamily: 'monospace',
    }).setOrigin(0.5);

    // Back button
    const backBtn = this.add.text(20, 20, '< BACK', {
      fontSize: '14px',
      color: '#aaaaaa',
      fontFamily: 'monospace',
    }).setInteractive({ useHandCursor: true });

    backBtn.on('pointerdown', () => {
      this.scene.start('MainMenuScene');
    });

    // Level buttons (3 levels for M1)
    for (let i = 0; i < 3; i++) {
      const y = 160 + i * 100;
      const levelNum = i + 1;

      const bg = this.add.rectangle(GAME_WIDTH / 2, y, 200, 70, 0x334455);
      bg.setInteractive({ useHandCursor: true });

      this.add.text(GAME_WIDTH / 2, y - 10, `Level ${levelNum}`, {
        fontSize: '18px',
        color: '#ffffff',
        fontFamily: 'monospace',
      }).setOrigin(0.5);

      this.add.text(GAME_WIDTH / 2, y + 14, `Wave x${levelNum}`, {
        fontSize: '11px',
        color: '#aaaaaa',
        fontFamily: 'monospace',
      }).setOrigin(0.5);

      bg.on('pointerover', () => bg.setFillStyle(0x445566));
      bg.on('pointerout', () => bg.setFillStyle(0x334455));
      bg.on('pointerdown', () => {
        this.scene.start('BattleScene', { levelId: levelNum });
      });
    }
  }
}
