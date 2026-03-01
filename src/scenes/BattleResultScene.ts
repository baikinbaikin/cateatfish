import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from '../constants';
import { GameState } from '../data/GameState';
import { saveGame } from '../data/SaveManager';
import { getLevelDef } from '../data/LevelDatabase';
import { calculateStars } from '../battle/StarRating';
import { AudioManager } from '../audio/AudioManager';

interface BattleResultData {
  victory?: boolean;
  levelId?: number;
  elapsedMs?: number;
  allAlive?: boolean;
  autoPlay?: boolean;
  autoPlayAll?: boolean;
}

export class BattleResultScene extends Phaser.Scene {
  private victory: boolean = false;
  private levelId: number = 1;
  private elapsedMs: number = 0;
  private allAlive: boolean = false;
  private autoPlay: boolean = false;
  private autoPlayAll: boolean = false;

  constructor() {
    super({ key: 'BattleResultScene' });
  }

  init(data: BattleResultData): void {
    this.victory = data.victory ?? false;
    this.levelId = data.levelId ?? 1;
    this.elapsedMs = data.elapsedMs ?? 0;
    this.allAlive = data.allAlive ?? false;
    this.autoPlay = data.autoPlay ?? false;
    this.autoPlayAll = data.autoPlayAll ?? false;
  }

  create(): void {
    this.cameras.main.fadeIn(300, 0, 0, 0);

    // Play victory or defeat fanfare
    AudioManager.playBGM(this.victory ? 'victory' : 'defeat');

    const titleText = this.victory ? '勝利！' : '戰敗';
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
      // Calculate stars dynamically
      const levelDef = getLevelDef(this.levelId);
      const timeLimitSec = levelDef?.timeLimitSec ?? 60;
      const stars = calculateStars(this.elapsedMs, timeLimitSec, this.allAlive);

      const starStr = '★'.repeat(stars) + '☆'.repeat(3 - stars);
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

      // Time and survival info
      const totalSec = Math.floor(this.elapsedMs / 1000);
      const mm = String(Math.floor(totalSec / 60)).padStart(2, '0');
      const ss = String(totalSec % 60).padStart(2, '0');
      const survivalText = this.allAlive ? '全員存活' : '有夥伴陣亡';

      this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 3 + 55, `時間: ${mm}:${ss}  |  ${survivalText}`, {
        fontSize: '9px',
        color: '#aaaaaa',
        fontFamily: 'monospace',
      }).setOrigin(0.5);

      // Gold reward (from CSV, fallback to levelId * 50)
      const goldReward = levelDef?.goldReward ?? this.levelId * 50;
      const expReward = levelDef?.expReward ?? 0;
      GameState.addGold(goldReward);
      if (expReward > 0) {
        GameState.addExpToParty(expReward);
      }
      GameState.completeLevelWithStars(this.levelId, stars);
      saveGame();

      const goldText = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 3 + 75, `+${goldReward} 魚乾`, {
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

      // EXP reward
      if (expReward > 0) {
        const expText = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 3 + 95, `+${expReward} 經驗`, {
          fontSize: '14px',
          color: '#44ccff',
          fontFamily: 'monospace',
        }).setOrigin(0.5).setAlpha(0);

        this.tweens.add({
          targets: expText,
          alpha: 1,
          duration: 300,
          delay: 700,
        });
      }

      // Total gold
      this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 3 + 115, `總計: ${GameState.gold} 魚乾`, {
        fontSize: '11px',
        color: '#888888',
        fontFamily: 'monospace',
      }).setOrigin(0.5);
    }

    // Continue button
    const continueBtn = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 60, '[ 繼續 ]', {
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
      AudioManager.playSFX('button_click');
      this.cameras.main.fadeOut(300, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => {
        this.scene.start('MainCityScene');
      });
    });

    // Retry button (on defeat, manual play only)
    if (!this.victory && !this.autoPlay) {
      const retryBtn = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 100, '[ 重試 ]', {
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
        AudioManager.playSFX('button_click');
        this.cameras.main.fadeOut(300, 0, 0, 0);
        this.cameras.main.once('camerafadeoutcomplete', () => {
          this.scene.start('BattleScene', { levelId: this.levelId });
        });
      });
    }

    // Auto-play: auto-advance after 2 seconds
    if (this.autoPlay) {
      this.setupAutoAdvance(continueBtn);
    }
  }

  private setupAutoAdvance(continueBtn: Phaser.GameObjects.Text): void {
    const DELAY_MS = 2000;
    const startTime = this.time.now;

    // Countdown text
    const countdownText = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 90, '', {
      fontSize: '10px',
      color: '#44ccff',
      fontFamily: 'monospace',
    }).setOrigin(0.5);

    // Determine destination
    const isAllComplete = this.autoPlayAll && this.levelId >= 12;
    const nextLabel = this.autoPlayAll && !isAllComplete
      ? `下一關 (Level ${this.levelId + 1})`
      : '返回主城';

    if (isAllComplete) {
      this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 110, '🎉 全部通關！', {
        fontSize: '14px',
        color: '#ffcc00',
        fontFamily: 'monospace',
        fontStyle: 'bold',
      }).setOrigin(0.5);
    }

    // Update countdown label
    continueBtn.setText(`[ ${nextLabel} ]`);

    // Timer event for auto-advance
    const timerEvent = this.time.addEvent({
      delay: 100,
      loop: true,
      callback: () => {
        const elapsed = this.time.now - startTime;
        const remaining = Math.max(0, DELAY_MS - elapsed);
        countdownText.setText(`🤖 ${(remaining / 1000).toFixed(1)}s`);

        if (remaining <= 0) {
          timerEvent.destroy();
          this.doAutoAdvance();
        }
      },
    });

    // Clicking continue also triggers immediate advance
    continueBtn.removeAllListeners();
    continueBtn.on('pointerdown', () => {
      timerEvent.destroy();
      this.doAutoAdvance();
    });
  }

  private doAutoAdvance(): void {
    this.cameras.main.fadeOut(300, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      if (this.autoPlayAll && this.levelId < 12) {
        // Advance to next level
        this.scene.start('BattleScene', {
          levelId: this.levelId + 1,
          autoPlay: true,
          autoPlayAll: true,
        });
      } else {
        // Single-level auto-play or all levels complete → main city
        this.scene.start('MainCityScene');
      }
    });
  }
}
