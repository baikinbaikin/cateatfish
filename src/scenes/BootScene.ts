import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, VERSION, GEM_COLOR_HEX, GemColor } from '../constants';
import { loadGame } from '../data/SaveManager';
import { AudioManager } from '../audio/AudioManager';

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

    this.add.text(GAME_WIDTH / 2, barY - 30, 'LOADING...', {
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

    // Generate placeholder textures
    this.generateGemTextures();
    this.generatePlaceholderTextures();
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

  private generateGemTextures(): void {
    const size = 16;
    const colors: [GemColor, string][] = [
      [GemColor.RED, 'gem_red'],
      [GemColor.BLUE, 'gem_blue'],
      [GemColor.GREEN, 'gem_green'],
      [GemColor.YELLOW, 'gem_yellow'],
      [GemColor.PURPLE, 'gem_purple'],
      [GemColor.HEART, 'gem_heart'],
    ];

    for (const [colorEnum, key] of colors) {
      const g = this.add.graphics();
      const hex = GEM_COLOR_HEX[colorEnum];

      g.fillStyle(hex, 1);
      g.fillRect(2, 0, 12, 16);
      g.fillRect(0, 2, 16, 12);

      g.fillStyle(0xffffff, 0.3);
      g.fillRect(3, 1, 4, 4);

      g.generateTexture(key, size, size);
      g.destroy();
    }
  }

  private generatePlaceholderTextures(): void {
    const heroColors = [0xe74c3c, 0x3498db, 0x2ecc71, 0xf1c40f, 0x9b59b6, 0xff69b4, 0xe74c3c, 0x3498db];
    const heroNames = ['hero_0', 'hero_1', 'hero_2', 'hero_3', 'hero_4', 'hero_5', 'hero_6', 'hero_7'];
    for (let i = 0; i < heroColors.length; i++) {
      const g = this.add.graphics();
      g.fillStyle(heroColors[i], 1);
      g.fillRect(0, 0, 32, 32);
      g.fillStyle(0xffffff, 0.5);
      g.fillRect(10, 6, 12, 8);
      g.fillRect(8, 16, 16, 12);
      g.generateTexture(heroNames[i], 32, 32);
      g.destroy();
    }

    const g = this.add.graphics();
    g.fillStyle(0x555555, 1);
    g.fillRect(0, 0, 32, 32);
    g.fillStyle(0xff0000, 0.7);
    g.fillRect(8, 8, 6, 6);
    g.fillRect(18, 8, 6, 6);
    g.fillRect(10, 20, 12, 4);
    g.generateTexture('enemy_default', 32, 32);
    g.destroy();
  }
}
