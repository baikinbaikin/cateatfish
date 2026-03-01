import Phaser from 'phaser';
import { GAME_WIDTH, VERSION } from '../constants';
import { GameState } from '../data/GameState';
import { LEVEL_DATABASE } from '../data/LevelDatabase';
import { getHeroDef, HERO_DATABASE } from '../data/HeroDatabase';
import { AudioManager } from '../audio/AudioManager';

export class MainCityScene extends Phaser.Scene {
  constructor() {
    super({ key: 'MainCityScene' });
  }

  create(): void {
    this.cameras.main.fadeIn(300, 0, 0, 0);
    AudioManager.playBGM('menu');

    this.createTopBar();
    this.createTitle();
    this.createPartyPreview();
    this.createLevelProgress();
    this.createAutoPlay();
    this.createBottomNav();
  }

  // === Zone A: Top Status Bar (y=0~40) ===
  private createTopBar(): void {
    this.add.rectangle(180, 20, 360, 40, 0x111122);
    this.add.rectangle(180, 40, 360, 1, 0x333355);

    this.add.text(16, 20, `魚乾: ${GameState.gold}`, {
      fontSize: '11px',
      color: '#f1c40f',
      fontFamily: 'monospace',
    }).setOrigin(0, 0.5);

    // Audio toggle
    const audioIcon = () => AudioManager.isMusicMuted && AudioManager.isSfxMuted ? '🔇' : '🔊';
    const audioBtn = this.add.text(GAME_WIDTH - 30, 20, audioIcon(), {
      fontSize: '16px',
      fontFamily: 'monospace',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    audioBtn.on('pointerdown', () => {
      AudioManager.toggleMusic();
      AudioManager.toggleSfx();
      audioBtn.setText(audioIcon());
    });
  }

  // === Zone B: Title + Deco (y=40~180) ===
  private createTitle(): void {
    this.add.text(GAME_WIDTH / 2, 80, '喵咪配對樂', {
      fontSize: '32px',
      color: '#ffffff',
      fontFamily: 'monospace',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    this.add.text(GAME_WIDTH / 2, 110, '貓咪冒險三消', {
      fontSize: '12px',
      color: '#aaaaaa',
      fontFamily: 'monospace',
    }).setOrigin(0.5);

    // Decorative gems using actual gem sprites
    const gemKeys = ['gem_red', 'gem_blue', 'gem_green', 'gem_yellow', 'gem_purple'];
    for (let i = 0; i < 5; i++) {
      const gem = this.add.sprite(100 + i * 40, 145, gemKeys[i]);
      gem.setDisplaySize(16, 16);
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

    this.add.text(10, 168, `v${VERSION}`, {
      fontSize: '9px',
      color: '#333344',
      fontFamily: 'monospace',
    });
  }

  // === Zone C1: Party Preview (y=195~280) ===
  private createPartyPreview(): void {
    // Card background
    this.add.rectangle(GAME_WIDTH / 2, 237, 320, 80, 0x1a1a30)
      .setStrokeStyle(1, 0x333355);

    // Header
    this.add.text(20, 200, '我的貓隊', {
      fontSize: '12px',
      color: '#cccccc',
      fontFamily: 'monospace',
      fontStyle: 'bold',
    });

    // Edit button
    const editBtn = this.add.text(340, 200, '編輯 >', {
      fontSize: '11px',
      color: '#44ccff',
      fontFamily: 'monospace',
    }).setOrigin(1, 0).setInteractive({ useHandCursor: true });

    editBtn.on('pointerover', () => editBtn.setColor('#ffffff'));
    editBtn.on('pointerout', () => editBtn.setColor('#44ccff'));
    editBtn.on('pointerdown', () => {
      AudioManager.playSFX('button_click');
      this.cameras.main.fadeOut(300, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => {
        this.scene.start('TeamSelectScene', { returnScene: 'MainCityScene' });
      });
    });

    // 5 hero slots
    const partyIds = GameState.selectedPartyIds;
    const slotStartX = 40;
    const slotSpacing = 60;
    const slotY = 237;

    for (let i = 0; i < 5; i++) {
      const x = slotStartX + i * slotSpacing;
      if (i < partyIds.length) {
        const hero = getHeroDef(partyIds[i]);
        if (hero) {
          const heroIndex = HERO_DATABASE.findIndex((h) => h.id === hero.id);
          const textureKey = heroIndex >= 0 ? `hero_${heroIndex}` : 'hero_0';
          const inst = GameState.getHeroInstance(hero.id);
          this.add.sprite(x, slotY - 6, textureKey).setDisplaySize(24, 24);
          this.add.text(x, slotY + 12, hero.name, {
            fontSize: '8px',
            color: '#cccccc',
            fontFamily: 'monospace',
          }).setOrigin(0.5);
          this.add.text(x, slotY + 22, `Lv.${inst.level}`, {
            fontSize: '7px',
            color: '#aaaaaa',
            fontFamily: 'monospace',
          }).setOrigin(0.5);
        }
      } else {
        this.add.rectangle(x, slotY - 6, 24, 24, 0x333344)
          .setStrokeStyle(1, 0x444466);
      }
    }

    // Leader skill
    const leader = partyIds.length > 0 ? getHeroDef(partyIds[0]) : undefined;
    if (leader?.leaderSkill) {
      this.add.text(20, 265, `★ 隊長技: ${leader.leaderSkill.name}`, {
        fontSize: '9px',
        color: '#ffdd44',
        fontFamily: 'monospace',
      });
    }
  }

  // === Zone C2: Level Progress (y=290~410) ===
  private createLevelProgress(): void {
    // Card background
    this.add.rectangle(GAME_WIDTH / 2, 350, 320, 115, 0x1a1a30)
      .setStrokeStyle(1, 0x333355);

    this.add.text(20, 298, '關卡進度', {
      fontSize: '12px',
      color: '#cccccc',
      fontFamily: 'monospace',
      fontStyle: 'bold',
    });

    let totalStars = 0;
    const maxStars = LEVEL_DATABASE.length * 3;
    let clearedCount = 0;

    for (const level of LEVEL_DATABASE) {
      const stars = GameState.getLevelStars(level.id);
      totalStars += stars;
      if (stars > 0) clearedCount++;
    }

    // Summary stats
    this.add.text(30, 318, `通關: ${clearedCount} / ${LEVEL_DATABASE.length} 關卡`, {
      fontSize: '11px',
      color: '#cccccc',
      fontFamily: 'monospace',
    });

    this.add.text(30, 338, `★ ${totalStars} / ${maxStars}`, {
      fontSize: '14px',
      color: '#ffcc00',
      fontFamily: 'monospace',
      fontStyle: 'bold',
    });

    // Show last few levels with stars
    const recentLevels = LEVEL_DATABASE.filter((l) => GameState.isLevelUnlocked(l.id)).slice(-4);
    recentLevels.forEach((level, i) => {
      const y = 362 + i * 14;
      const stars = GameState.getLevelStars(level.id);
      const starStr = '★'.repeat(stars) + '☆'.repeat(3 - stars);

      this.add.text(30, y, `${starStr} ${level.id}. ${level.name}`, {
        fontSize: '9px',
        color: '#aaaaaa',
        fontFamily: 'monospace',
      });
    });
  }

  // === Zone C3: Auto-Play (y=420~540) ===
  private createAutoPlay(): void {
    this.add.rectangle(GAME_WIDTH / 2, 480, 320, 110, 0x161622)
      .setStrokeStyle(1, 0x282840);

    this.add.text(GAME_WIDTH / 2, 445, '— 自動試玩 —', {
      fontSize: '11px',
      color: '#888899',
      fontFamily: 'monospace',
    }).setOrigin(0.5);

    // "全部 12 關" button
    const allBtn = this.add.text(GAME_WIDTH / 2 - 55, 480, '[ 全 12 關 ]', {
      fontSize: '13px',
      color: '#44ccff',
      fontFamily: 'monospace',
      fontStyle: 'bold',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    allBtn.on('pointerover', () => allBtn.setColor('#ffffff'));
    allBtn.on('pointerout', () => allBtn.setColor('#44ccff'));
    allBtn.on('pointerdown', () => {
      AudioManager.playSFX('button_click');
      this.cameras.main.fadeOut(300, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => {
        this.scene.start('BattleScene', { levelId: 1, autoPlay: true, autoPlayAll: true });
      });
    });

    // "單關" button
    const singleBtn = this.add.text(GAME_WIDTH / 2 + 65, 480, '[ 單關 ]', {
      fontSize: '13px',
      color: '#ffcc00',
      fontFamily: 'monospace',
      fontStyle: 'bold',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    singleBtn.on('pointerover', () => singleBtn.setColor('#ffffff'));
    singleBtn.on('pointerout', () => singleBtn.setColor('#ffcc00'));
    singleBtn.on('pointerdown', () => {
      AudioManager.playSFX('button_click');
      this.cameras.main.fadeOut(300, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => {
        this.scene.start('LevelSelectScene', { autoPlay: true });
      });
    });

    this.add.text(GAME_WIDTH / 2, 510, '🤖 觀看 Bot 自動對戰', {
      fontSize: '9px',
      color: '#555566',
      fontFamily: 'monospace',
    }).setOrigin(0.5);
  }

  // === Zone D: Bottom Nav Bar (y=560~640) ===
  private createBottomNav(): void {
    this.add.rectangle(180, 590, 360, 100, 0x111122);
    this.add.rectangle(180, 540, 360, 1, 0x333355);

    const buttons: { label: string; x: number; color: string; action: () => void }[] = [
      {
        label: '夥伴', x: 45, color: '#44ccff',
        action: () => {
          this.cameras.main.fadeOut(300, 0, 0, 0);
          this.cameras.main.once('camerafadeoutcomplete', () => {
            this.scene.start('TeamSelectScene', { returnScene: 'MainCityScene' });
          });
        },
      },
      {
        label: '冒險', x: 135, color: '#ffcc00',
        action: () => {
          this.cameras.main.fadeOut(300, 0, 0, 0);
          this.cameras.main.once('camerafadeoutcomplete', () => {
            this.scene.start('LevelSelectScene');
          });
        },
      },
      {
        label: '商店', x: 225, color: '#666666',
        action: () => this.showToast(),
      },
      {
        label: '每日', x: 315, color: '#666666',
        action: () => this.showToast(),
      },
    ];

    for (const btn of buttons) {
      const text = this.add.text(btn.x, 590, `[ ${btn.label} ]`, {
        fontSize: '14px',
        color: btn.color,
        fontFamily: 'monospace',
        fontStyle: 'bold',
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });

      text.on('pointerover', () => text.setColor('#ffffff'));
      text.on('pointerout', () => text.setColor(btn.color));
      text.on('pointerdown', () => {
        AudioManager.playSFX('button_click');
        btn.action();
      });
    }
  }

  private showToast(): void {
    const toast = this.add.text(GAME_WIDTH / 2, 530, '敬請期待喵！', {
      fontSize: '14px',
      color: '#ff9944',
      fontFamily: 'monospace',
      fontStyle: 'bold',
    }).setOrigin(0.5).setAlpha(1);

    this.tweens.add({
      targets: toast,
      alpha: 0,
      duration: 1500,
      onComplete: () => toast.destroy(),
    });
  }
}
