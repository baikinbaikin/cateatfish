import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from '../constants';
import { LEVEL_DATABASE } from '../data/LevelDatabase';
import { GameState } from '../data/GameState';
import { AudioManager } from '../audio/AudioManager';
import { getHeroDef } from '../data/HeroDatabase';

export class LevelSelectScene extends Phaser.Scene {
  constructor() {
    super({ key: 'LevelSelectScene' });
  }

  create(): void {
    this.cameras.main.fadeIn(300, 0, 0, 0);

    // Continue menu BGM (no-op if already playing)
    AudioManager.playBGM('menu');

    this.add.text(GAME_WIDTH / 2, 50, 'SELECT LEVEL', {
      fontSize: '20px',
      color: '#ffffff',
      fontFamily: 'monospace',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    // Team button (header right)
    const teamBtn = this.add.text(GAME_WIDTH - 20, 48, 'TEAM >', {
      fontSize: '12px',
      color: '#44ccff',
      fontFamily: 'monospace',
      fontStyle: 'bold',
    }).setOrigin(1, 0.5).setInteractive({ useHandCursor: true });

    teamBtn.on('pointerover', () => teamBtn.setColor('#ffffff'));
    teamBtn.on('pointerout', () => teamBtn.setColor('#44ccff'));
    teamBtn.on('pointerdown', () => {
      AudioManager.playSFX('button_click');
      this.cameras.main.fadeOut(300, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => {
        this.scene.start('TeamSelectScene', { returnScene: 'LevelSelectScene' });
      });
    });

    // Party preview (under header)
    const partyIds = GameState.selectedPartyIds;
    const partyNames = partyIds
      .map((id) => getHeroDef(id)?.name ?? '?')
      .join(' ');
    this.add.text(GAME_WIDTH / 2, 78, `隊伍: ${partyNames}`, {
      fontSize: '9px',
      color: '#666666',
      fontFamily: 'monospace',
    }).setOrigin(0.5);

    // Gold display
    this.add.text(GAME_WIDTH - 20, 20, `Gold: ${GameState.gold}`, {
      fontSize: '11px',
      color: '#f1c40f',
      fontFamily: 'monospace',
    }).setOrigin(1, 0);

    // Back button
    const backBtn = this.add.text(20, 20, '< MENU', {
      fontSize: '14px',
      color: '#aaaaaa',
      fontFamily: 'monospace',
    }).setInteractive({ useHandCursor: true });

    backBtn.on('pointerdown', () => {
      AudioManager.playSFX('button_click');
      this.cameras.main.fadeOut(300, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => {
        this.scene.start('MainMenuScene');
      });
    });

    // Level buttons
    LEVEL_DATABASE.forEach((level, i) => {
      const y = 130 + i * 110;
      const unlocked = GameState.isLevelUnlocked(level.id);
      const stars = GameState.getLevelStars(level.id);

      const bgColor = unlocked ? 0x334455 : 0x222233;
      const bg = this.add.rectangle(GAME_WIDTH / 2, y, 240, 80, bgColor)
        .setStrokeStyle(1, unlocked ? 0x556677 : 0x333344);

      // Level name
      const nameColor = unlocked ? '#ffffff' : '#555555';
      this.add.text(GAME_WIDTH / 2, y - 16, `${level.id}. ${level.name}`, {
        fontSize: '16px',
        color: nameColor,
        fontFamily: 'monospace',
      }).setOrigin(0.5);

      // Wave info
      this.add.text(GAME_WIDTH / 2, y + 4, `${level.waves.length} waves`, {
        fontSize: '10px',
        color: unlocked ? '#888888' : '#444444',
        fontFamily: 'monospace',
      }).setOrigin(0.5);

      // Stars
      if (stars > 0) {
        const starStr = '★'.repeat(stars) + '☆'.repeat(3 - stars);
        this.add.text(GAME_WIDTH / 2, y + 20, starStr, {
          fontSize: '14px',
          color: '#ffcc00',
          fontFamily: 'monospace',
        }).setOrigin(0.5);
      } else if (unlocked) {
        this.add.text(GAME_WIDTH / 2, y + 20, '☆ ☆ ☆', {
          fontSize: '14px',
          color: '#444444',
          fontFamily: 'monospace',
        }).setOrigin(0.5);
      } else {
        this.add.text(GAME_WIDTH / 2, y + 20, 'LOCKED', {
          fontSize: '12px',
          color: '#444444',
          fontFamily: 'monospace',
        }).setOrigin(0.5);
      }

      if (unlocked) {
        bg.setInteractive({ useHandCursor: true });
        bg.on('pointerover', () => bg.setFillStyle(0x445566));
        bg.on('pointerout', () => bg.setFillStyle(0x334455));
        bg.on('pointerdown', () => {
          AudioManager.playSFX('button_click');
          this.cameras.main.fadeOut(300, 0, 0, 0);
          this.cameras.main.once('camerafadeoutcomplete', () => {
            this.scene.start('BattleScene', { levelId: level.id });
          });
        });
      }
    });

    // Bottom hint
    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT - 30, 'Clear a level to unlock the next!', {
      fontSize: '9px',
      color: '#555555',
      fontFamily: 'monospace',
    }).setOrigin(0.5);
  }
}
