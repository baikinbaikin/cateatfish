import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, VERSION } from '../constants';
import { AudioManager } from '../audio/AudioManager';

export class MainMenuScene extends Phaser.Scene {
  constructor() {
    super({ key: 'MainMenuScene' });
  }

  create(): void {
    this.cameras.main.fadeIn(300, 0, 0, 0);

    // Start menu BGM
    AudioManager.playBGM('menu');

    // Title
    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 3 - 20, 'MATCH LAND', {
      fontSize: '32px',
      color: '#ffffff',
      fontFamily: 'monospace',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    // Subtitle
    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 3 + 20, 'Pixel Match-3 RPG', {
      fontSize: '12px',
      color: '#aaaaaa',
      fontFamily: 'monospace',
    }).setOrigin(0.5);

    // Decorative gems
    const gemColors = [0xe74c3c, 0x3498db, 0x2ecc71, 0xf1c40f, 0x9b59b6];
    for (let i = 0; i < 5; i++) {
      const gem = this.add.rectangle(
        100 + i * 40, GAME_HEIGHT / 3 + 60,
        16, 16,
        gemColors[i],
      );
      this.tweens.add({
        targets: gem,
        y: gem.y - 8,
        duration: 600,
        yoyo: true,
        repeat: -1,
        delay: i * 120,
        ease: 'Sine.easeInOut',
      });
    }

    // Team button
    const teamBtn = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 25, '[ TEAM ]', {
      fontSize: '16px',
      color: '#44ccff',
      fontFamily: 'monospace',
      fontStyle: 'bold',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    teamBtn.on('pointerover', () => teamBtn.setColor('#ffffff'));
    teamBtn.on('pointerout', () => teamBtn.setColor('#44ccff'));
    teamBtn.on('pointerdown', () => {
      AudioManager.playSFX('button_click');
      this.cameras.main.fadeOut(300, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => {
        this.scene.start('TeamSelectScene', { returnScene: 'MainMenuScene' });
      });
    });

    // Start button
    const startBtn = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 60, '[ START ]', {
      fontSize: '22px',
      color: '#ffcc00',
      fontFamily: 'monospace',
      fontStyle: 'bold',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    this.tweens.add({
      targets: startBtn,
      alpha: 0.6,
      duration: 800,
      yoyo: true,
      repeat: -1,
    });

    startBtn.on('pointerover', () => startBtn.setColor('#ffffff'));
    startBtn.on('pointerout', () => startBtn.setColor('#ffcc00'));
    startBtn.on('pointerdown', () => {
      AudioManager.playSFX('button_click');
      this.cameras.main.fadeOut(300, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => {
        this.scene.start('LevelSelectScene');
      });
    });

    // Audio toggle button (top-right)
    const audioIcon = () => AudioManager.isMusicMuted && AudioManager.isSfxMuted ? '🔇' : '🔊';
    const audioBtn = this.add.text(GAME_WIDTH - 30, 16, audioIcon(), {
      fontSize: '16px',
      fontFamily: 'monospace',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    audioBtn.on('pointerdown', () => {
      AudioManager.toggleMusic();
      AudioManager.toggleSfx();
      audioBtn.setText(audioIcon());
    });

    // Version
    this.add.text(4, GAME_HEIGHT - 16, `v${VERSION}`, {
      fontSize: '10px',
      color: '#444444',
      fontFamily: 'monospace',
    });
  }
}
