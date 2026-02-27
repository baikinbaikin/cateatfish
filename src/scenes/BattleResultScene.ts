import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from '../constants';

export class BattleResultScene extends Phaser.Scene {
  private victory: boolean = false;
  private levelId: number = 1;

  constructor() {
    super({ key: 'BattleResultScene' });
  }

  init(data: { victory?: boolean; levelId?: number }): void {
    this.victory = data.victory ?? false;
    this.levelId = data.levelId ?? 1;
  }

  create(): void {
    const titleText = this.victory ? 'VICTORY!' : 'DEFEAT';
    const titleColor = this.victory ? '#ffcc00' : '#ff4444';

    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 3, titleText, {
      fontSize: '28px',
      color: titleColor,
      fontFamily: 'monospace',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    // Stars (placeholder)
    if (this.victory) {
      const stars = '★ ★ ★';
      this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 3 + 50, stars, {
        fontSize: '24px',
        color: '#ffcc00',
        fontFamily: 'monospace',
      }).setOrigin(0.5);
    }

    // Continue button
    const continueBtn = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 40, '[ CONTINUE ]', {
      fontSize: '18px',
      color: '#ffffff',
      fontFamily: 'monospace',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    continueBtn.on('pointerdown', () => {
      this.scene.start('LevelSelectScene');
    });

    // Retry button (on defeat)
    if (!this.victory) {
      const retryBtn = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 80, '[ RETRY ]', {
        fontSize: '18px',
        color: '#ffcc00',
        fontFamily: 'monospace',
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });

      retryBtn.on('pointerdown', () => {
        this.scene.start('BattleScene', { levelId: this.levelId });
      });
    }
  }
}
