import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from '../constants';
import { LEVEL_DATABASE } from '../data/LevelDatabase';
import { GameState } from '../data/GameState';
import { AudioManager } from '../audio/AudioManager';
import { getHeroDef } from '../data/HeroDatabase';

export class LevelSelectScene extends Phaser.Scene {
  private scrollContainer!: Phaser.GameObjects.Container;
  private scrollY: number = 0;
  private isDragging: boolean = false;
  private dragStartY: number = 0;
  private dragStartScrollY: number = 0;

  // Scroll bounds
  private readonly SCROLL_TOP = 90;
  private readonly SCROLL_BOTTOM = 540;
  private readonly ITEM_HEIGHT = 68;
  private readonly ITEM_START_Y = 0;

  // Auto-play flag
  private autoPlay: boolean = false;

  constructor() {
    super({ key: 'LevelSelectScene' });
  }

  init(data: { autoPlay?: boolean }): void {
    this.autoPlay = data.autoPlay ?? false;
  }

  create(): void {
    this.cameras.main.fadeIn(300, 0, 0, 0);
    this.scrollY = 0;
    this.isDragging = false;

    AudioManager.playBGM('menu');

    // === Fixed header (y=0~90) ===
    this.add.rectangle(180, 45, 360, 90, 0x1a1a2e).setDepth(10);

    this.add.text(GAME_WIDTH / 2, 30, '選擇路線', {
      fontSize: '20px',
      color: '#ffffff',
      fontFamily: 'monospace',
      fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(11);

    // Team button
    const teamBtn = this.add.text(GAME_WIDTH - 20, 28, '貓隊 >', {
      fontSize: '12px',
      color: '#44ccff',
      fontFamily: 'monospace',
      fontStyle: 'bold',
    }).setOrigin(1, 0.5).setInteractive({ useHandCursor: true }).setDepth(11);

    teamBtn.on('pointerover', () => teamBtn.setColor('#ffffff'));
    teamBtn.on('pointerout', () => teamBtn.setColor('#44ccff'));
    teamBtn.on('pointerdown', () => {
      AudioManager.playSFX('button_click');
      this.cameras.main.fadeOut(300, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => {
        this.scene.start('TeamSelectScene', { returnScene: 'LevelSelectScene' });
      });
    });

    // Party preview
    const partyIds = GameState.selectedPartyIds;
    const partyNames = partyIds
      .map((id) => getHeroDef(id)?.name ?? '?')
      .join(' ');
    this.add.text(GAME_WIDTH / 2, 58, `貓隊: ${partyNames}`, {
      fontSize: '9px',
      color: '#666666',
      fontFamily: 'monospace',
    }).setOrigin(0.5).setDepth(11);

    // Gold display
    this.add.text(GAME_WIDTH - 20, 8, `魚乾: ${GameState.gold}`, {
      fontSize: '11px',
      color: '#f1c40f',
      fontFamily: 'monospace',
    }).setOrigin(1, 0).setDepth(11);

    // Back button
    const backBtn = this.add.text(20, 8, '< 返回', {
      fontSize: '14px',
      color: '#aaaaaa',
      fontFamily: 'monospace',
    }).setInteractive({ useHandCursor: true }).setDepth(11);

    backBtn.on('pointerdown', () => {
      AudioManager.playSFX('button_click');
      this.cameras.main.fadeOut(300, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => {
        this.scene.start('MainCityScene');
      });
    });

    // Header bottom line
    this.add.rectangle(180, 90, 360, 1, 0x333355).setDepth(10);

    // === Scrollable content ===
    this.scrollContainer = this.add.container(0, this.SCROLL_TOP);

    LEVEL_DATABASE.forEach((level, i) => {
      const y = this.ITEM_START_Y + i * this.ITEM_HEIGHT;
      const unlocked = GameState.isLevelUnlocked(level.id);
      const stars = GameState.getLevelStars(level.id);

      const bgColor = unlocked ? 0x334455 : 0x222233;
      const bg = this.add.rectangle(GAME_WIDTH / 2, y + this.ITEM_HEIGHT / 2, 320, 60, bgColor)
        .setStrokeStyle(1, unlocked ? 0x556677 : 0x333344);

      // Level name + id
      const nameColor = unlocked ? '#ffffff' : '#555555';
      const nameText = this.add.text(60, y + 10, `${level.id}. ${level.name}`, {
        fontSize: '13px',
        color: nameColor,
        fontFamily: 'monospace',
        fontStyle: 'bold',
      });

      // Wave count + suggested level
      const infoColor = unlocked ? '#888888' : '#444444';
      const sugLvl = level.suggestedLevel ? `  Lv.${level.suggestedLevel}` : '';
      const infoText = this.add.text(60, y + 28, `${level.waves.length} 波${sugLvl}`, {
        fontSize: '9px',
        color: infoColor,
        fontFamily: 'monospace',
      });

      // Rewards
      const rewardColor = unlocked ? '#aaaaaa' : '#444444';
      const goldR = level.goldReward ?? 0;
      const expR = level.expReward ?? 0;
      const rewardText = this.add.text(60, y + 42, `${goldR}魚乾  ${expR}經驗`, {
        fontSize: '8px',
        color: rewardColor,
        fontFamily: 'monospace',
      });

      // Stars
      let starObj: Phaser.GameObjects.Text;
      if (stars > 0) {
        const starStr = '★'.repeat(stars) + '☆'.repeat(3 - stars);
        starObj = this.add.text(300, y + 14, starStr, {
          fontSize: '12px', color: '#ffcc00', fontFamily: 'monospace',
        }).setOrigin(1, 0);
      } else if (unlocked) {
        starObj = this.add.text(300, y + 14, '☆☆☆', {
          fontSize: '12px', color: '#444444', fontFamily: 'monospace',
        }).setOrigin(1, 0);
      } else {
        starObj = this.add.text(300, y + 18, '🔒', {
          fontSize: '12px', color: '#444444', fontFamily: 'monospace',
        }).setOrigin(1, 0);
      }

      this.scrollContainer.add([bg, nameText, infoText, rewardText, starObj]);

      if (unlocked) {
        bg.setInteractive({ useHandCursor: true });
        bg.on('pointerover', () => bg.setFillStyle(0x445566));
        bg.on('pointerout', () => bg.setFillStyle(0x334455));
        bg.on('pointerdown', () => {
          if (this.isDragging) return;
          AudioManager.playSFX('button_click');
          this.cameras.main.fadeOut(300, 0, 0, 0);
          this.cameras.main.once('camerafadeoutcomplete', () => {
            this.scene.start('BattleScene', {
              levelId: level.id,
              ...(this.autoPlay ? { autoPlay: true } : {}),
            });
          });
        });
      }
    });

    // === Bottom hint (fixed) ===
    this.add.rectangle(180, GAME_HEIGHT - 25, 360, 50, 0x1a1a2e).setDepth(10);
    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT - 30, '冒險解鎖下一站喵！', {
      fontSize: '9px',
      color: '#555555',
      fontFamily: 'monospace',
    }).setOrigin(0.5).setDepth(11);

    // === Scroll mask ===
    const maskShape = this.make.graphics({ x: 0, y: 0 });
    maskShape.fillRect(0, this.SCROLL_TOP, GAME_WIDTH, this.SCROLL_BOTTOM - this.SCROLL_TOP);
    const mask = maskShape.createGeometryMask();
    this.scrollContainer.setMask(mask);

    // === Scroll input ===
    this.setupScrollInput();
  }

  private setupScrollInput(): void {
    const totalHeight = LEVEL_DATABASE.length * this.ITEM_HEIGHT;
    const viewHeight = this.SCROLL_BOTTOM - this.SCROLL_TOP;
    const maxScroll = Math.max(0, totalHeight - viewHeight);

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (pointer.y < this.SCROLL_TOP || pointer.y > this.SCROLL_BOTTOM) return;
      this.isDragging = false;
      this.dragStartY = pointer.y;
      this.dragStartScrollY = this.scrollY;
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (!pointer.isDown) return;
      const dy = this.dragStartY - pointer.y;
      if (Math.abs(dy) > 5) this.isDragging = true;
      if (!this.isDragging) return;

      this.scrollY = Phaser.Math.Clamp(this.dragStartScrollY + dy, 0, maxScroll);
      this.scrollContainer.y = this.SCROLL_TOP - this.scrollY;
    });

    this.input.on('pointerup', () => {
      // Reset drag after a short delay to prevent click-through
      this.time.delayedCall(50, () => { this.isDragging = false; });
    });
  }
}
