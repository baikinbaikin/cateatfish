import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from '../constants';
import { GameState } from '../data/GameState';
import { saveGame } from '../data/SaveManager';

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
    this.cameras.main.fadeIn(300, 0, 0, 0);

    const titleText = this.victory ? 'VICTORY!' : 'DEFEAT';
    const titleColor = this.victory ? '#ffcc00' : '#ff4444';

    const title = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 3 - 20, titleText, {
      fontSize: '32px',
      color: titleColor,
      fontFamily: 'monospace',
      fontStyle: 'bold',
    }).setOrigin(0.5).setScale(0);

    // Bounce in title
    this.tweens.add({
      targets: title,
      scaleX: 1,
      scaleY: 1,
      duration: 400,
      ease: 'Back.easeOut',
    });

    if (this.victory) {
      // Stars
      const stars = 3; // M1: always 3 stars on victory
      const starStr = '★'.repeat(stars);
      const starsText = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 3 + 30, starStr, {
        fontSize: '28px',
        color: '#ffcc00',
        fontFamily: 'monospace',
      }).setOrigin(0.5).setAlpha(0);

      this.tweens.add({
        targets: starsText,
        alpha: 1,
        duration: 300,
        delay: 400,
      });

      // Gold reward
      const goldReward = this.levelId * 50;
      GameState.addGold(goldReward);
      GameState.completeLevelWithStars(this.levelId, stars);
      saveGame();

      const goldText = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 3 + 70, `+${goldReward} Gold`, {
        fontSize: '16px',
        color: '#f1c40f',
        fontFamily: 'monospace',
      }).setOrigin(0.5).setAlpha(0);

      this.tweens.add({
        targets: goldText,
        alpha: 1,
        duration: 300,
        delay: 600,
      });

      // Total gold
      this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 3 + 95, `Total: ${GameState.gold} Gold`, {
        fontSize: '11px',
        color: '#888888',
        fontFamily: 'monospace',
      }).setOrigin(0.5);
    }

    // Continue button
    const continueBtn = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 60, '[ CONTINUE ]', {
      fontSize: '18px',
      color: '#ffffff',
      fontFamily: 'monospace',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true }).setAlpha(0);

    this.tweens.add({
      targets: continueBtn,
      alpha: 1,
      duration: 300,
      delay: 800,
    });

    continueBtn.on('pointerover', () => continueBtn.setColor('#ffcc00'));
    continueBtn.on('pointerout', () => continueBtn.setColor('#ffffff'));
    continueBtn.on('pointerdown', () => {
      this.cameras.main.fadeOut(300, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => {
        this.scene.start('LevelSelectScene');
      });
    });

    // Retry button (on defeat)
    if (!this.victory) {
      const retryBtn = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 100, '[ RETRY ]', {
        fontSize: '18px',
        color: '#ffcc00',
        fontFamily: 'monospace',
      }).setOrigin(0.5).setInteractive({ useHandCursor: true }).setAlpha(0);

      this.tweens.add({
        targets: retryBtn,
        alpha: 1,
        duration: 300,
        delay: 1000,
      });

      retryBtn.on('pointerdown', () => {
        this.cameras.main.fadeOut(300, 0, 0, 0);
        this.cameras.main.once('camerafadeoutcomplete', () => {
          this.scene.start('BattleScene', { levelId: this.levelId });
        });
      });
    }
  }
}
