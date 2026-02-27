import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, VERSION, GEM_COLOR_HEX, GemColor } from '../constants';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  preload(): void {
    // Generate placeholder gem textures (16x16 colored squares)
    this.generateGemTextures();
    this.generatePlaceholderTextures();
  }

  create(): void {
    // Version text (bottom-left)
    this.add.text(4, GAME_HEIGHT - 16, `v${VERSION}`, {
      fontSize: '10px',
      color: '#666666',
      fontFamily: 'monospace',
    });

    this.scene.start('MainMenuScene');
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

      // Draw a simple pixel gem shape
      g.fillStyle(hex, 1);
      g.fillRect(2, 0, 12, 16);
      g.fillRect(0, 2, 16, 12);

      // Highlight
      g.fillStyle(0xffffff, 0.3);
      g.fillRect(3, 1, 4, 4);

      g.generateTexture(key, size, size);
      g.destroy();
    }
  }

  private generatePlaceholderTextures(): void {
    // Hero placeholder (32x32)
    const heroColors = [0xe74c3c, 0x3498db, 0x2ecc71];
    const heroNames = ['hero_0', 'hero_1', 'hero_2'];
    for (let i = 0; i < 3; i++) {
      const g = this.add.graphics();
      g.fillStyle(heroColors[i], 1);
      g.fillRect(0, 0, 32, 32);
      g.fillStyle(0xffffff, 0.5);
      g.fillRect(10, 6, 12, 8); // face area
      g.fillRect(8, 16, 16, 12); // body area
      g.generateTexture(heroNames[i], 32, 32);
      g.destroy();
    }

    // Enemy placeholder (32x32)
    const g = this.add.graphics();
    g.fillStyle(0x555555, 1);
    g.fillRect(0, 0, 32, 32);
    g.fillStyle(0xff0000, 0.7);
    g.fillRect(8, 8, 6, 6);
    g.fillRect(18, 8, 6, 6);
    g.fillRect(10, 20, 12, 4);
    g.generateTexture('enemy_default', 32, 32);
    g.destroy();

    // Button background (64x24)
    const bg = this.add.graphics();
    bg.fillStyle(0x444466, 1);
    bg.fillRect(0, 0, 64, 24);
    bg.fillStyle(0x555588, 1);
    bg.fillRect(1, 1, 62, 22);
    bg.generateTexture('btn_bg', 64, 24);
    bg.destroy();

    // Timer bar background
    const tb = this.add.graphics();
    tb.fillStyle(0x333333, 1);
    tb.fillRect(0, 0, GAME_WIDTH - 40, 8);
    tb.generateTexture('timer_bar_bg', GAME_WIDTH - 40, 8);
    tb.destroy();
  }
}
