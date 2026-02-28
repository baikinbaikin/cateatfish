import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, VERSION } from '../constants';
import { loadGame } from '../data/SaveManager';
import { AudioManager } from '../audio/AudioManager';
import { generateAllSprites } from '../rendering/ProceduralSprites';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  preload(): void {
    // Loading bar
    const barW = 200;
    const barH = 12;
    const barX = (GAME_WIDTH - barW) / 2;
    const barY = GAME_HEIGHT / 2;

    const bg = this.add.rectangle(barX + barW / 2, barY, barW, barH, 0x333333);
    const fill = this.add.rectangle(barX, barY, 0, barH, 0x3498db).setOrigin(0, 0.5);

    this.add.text(GAME_WIDTH / 2, barY - 30, '載入中喵...', {
      fontSize: '12px',
      color: '#888888',
      fontFamily: 'monospace',
    }).setOrigin(0.5);

    this.load.on('progress', (value: number) => {
      fill.width = barW * value;
    });

    this.load.on('complete', () => {
      bg.destroy();
      fill.destroy();
    });

    // Generate all sprite textures (heroes, enemies, gems)
    generateAllSprites(this);

    // Attempt to load external assets (silent fallback if missing)
    this.load.on('loaderror', () => { /* silently ignore missing external assets */ });
  }

  create(): void {
    // Load saved game
    loadGame();

    // Initialize audio system
    AudioManager.init();

    // Unlock AudioContext on first user gesture (iOS requirement)
    const unlockAudio = () => {
      AudioManager.unlock();
      this.game.canvas.removeEventListener('pointerdown', unlockAudio);
      this.game.canvas.removeEventListener('touchstart', unlockAudio);
    };
    this.game.canvas.addEventListener('pointerdown', unlockAudio);
    this.game.canvas.addEventListener('touchstart', unlockAudio);

    // Version text (bottom-left)
    this.add.text(4, GAME_HEIGHT - 16, `v${VERSION}`, {
      fontSize: '10px',
      color: '#666666',
      fontFamily: 'monospace',
    });

    // Fade to menu
    this.cameras.main.fadeIn(300, 0, 0, 0);
    this.time.delayedCall(400, () => {
      this.cameras.main.fadeOut(300, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => {
        this.scene.start('MainCityScene');
      });
    });
  }
}
