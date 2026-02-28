import Phaser from 'phaser';
import { GAME_WIDTH, GEM_COLOR_DISPLAY } from '../constants';
import { getHeroDef, HERO_DATABASE, HeroRarity, HeroClass } from '../data/HeroDatabase';
import { GameState } from '../data/GameState';
import { saveGame } from '../data/SaveManager';
import {
  scaledAttack,
  scaledHp,
  expThreshold,
  levelUpGoldCost,
  canLevelUp,
  MAX_LEVEL,
} from '../data/HeroInstance';
import { AudioManager } from '../audio/AudioManager';

const RARITY_NAMES: Record<HeroRarity, string> = {
  [HeroRarity.COMMON]: '普通',
  [HeroRarity.UNCOMMON]: '優良',
  [HeroRarity.RARE]: '稀有',
  [HeroRarity.EPIC]: '史詩',
  [HeroRarity.LEGENDARY]: '傳說',
};

const RARITY_COLORS: Record<HeroRarity, string> = {
  [HeroRarity.COMMON]: '#aaaaaa',
  [HeroRarity.UNCOMMON]: '#2ecc71',
  [HeroRarity.RARE]: '#3498db',
  [HeroRarity.EPIC]: '#9b59b6',
  [HeroRarity.LEGENDARY]: '#f1c40f',
};

const CLASS_NAMES: Record<HeroClass, string> = {
  [HeroClass.WARRIOR]: '勇士貓',
  [HeroClass.MAGE]: '魔法貓',
  [HeroClass.TANK]: '守護貓',
  [HeroClass.HEALER]: '治療貓',
  [HeroClass.RANGER]: '獵手貓',
  [HeroClass.NOMAD]: '浪浪貓',
};

export class HeroDetailScene extends Phaser.Scene {
  private heroId: string = '';
  private returnScene: string = 'TeamSelectScene';

  // Dynamic UI elements
  private levelText!: Phaser.GameObjects.Text;
  private atkText!: Phaser.GameObjects.Text;
  private hpText!: Phaser.GameObjects.Text;
  private expText!: Phaser.GameObjects.Text;
  private expBar!: Phaser.GameObjects.Rectangle;
  // expBarBg not referenced after creation, but needed visually
  private goldText!: Phaser.GameObjects.Text;
  private costText!: Phaser.GameObjects.Text;
  private levelUpBtn!: Phaser.GameObjects.Text;

  constructor() {
    super({ key: 'HeroDetailScene' });
  }

  init(data: { heroId?: string; returnScene?: string }): void {
    this.heroId = data.heroId ?? '';
    this.returnScene = data.returnScene ?? 'TeamSelectScene';
  }

  create(): void {
    this.cameras.main.fadeIn(300, 0, 0, 0);

    const def = getHeroDef(this.heroId);
    if (!def) {
      this.scene.start(this.returnScene);
      return;
    }

    const inst = GameState.getHeroInstance(this.heroId);

    // === Header ===
    const backBtn = this.add.text(16, 18, '< 返回', {
      fontSize: '14px',
      color: '#aaaaaa',
      fontFamily: 'monospace',
    }).setInteractive({ useHandCursor: true });

    backBtn.on('pointerdown', () => {
      AudioManager.playSFX('button_click');
      this.cameras.main.fadeOut(300, 0, 0, 0);
      this.cameras.main.once('camerafadeoutcomplete', () => {
        this.scene.start(this.returnScene, { returnScene: 'MainCityScene' });
      });
    });

    // === Hero Avatar ===
    const heroIndex = HERO_DATABASE.findIndex((h) => h.id === this.heroId);
    const textureKey = heroIndex >= 0 ? `hero_${heroIndex}` : 'hero_0';
    const avatarSprite = this.add.sprite(GAME_WIDTH / 2, 90, textureKey);
    avatarSprite.setDisplaySize(64, 64);
    // Border around avatar
    this.add.rectangle(GAME_WIDTH / 2, 90, 68, 68)
      .setFillStyle(0x000000, 0)
      .setStrokeStyle(2, 0xffffff);

    // Name
    this.add.text(GAME_WIDTH / 2, 138, def.name, {
      fontSize: '24px',
      color: '#ffffff',
      fontFamily: 'monospace',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    // Rarity + Class
    const rarityColor = RARITY_COLORS[def.rarity];
    const rarityName = RARITY_NAMES[def.rarity];
    const className = CLASS_NAMES[def.heroClass];
    const colorName = GEM_COLOR_DISPLAY[def.color] ?? '???';

    this.add.text(GAME_WIDTH / 2, 162, `${rarityName} ${className}  ·  ${colorName}`, {
      fontSize: '10px',
      color: rarityColor,
      fontFamily: 'monospace',
    }).setOrigin(0.5);

    // === Level ===
    this.levelText = this.add.text(GAME_WIDTH / 2, 195, '', {
      fontSize: '18px',
      color: '#ffcc00',
      fontFamily: 'monospace',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    // === Stats Card ===
    this.add.rectangle(GAME_WIDTH / 2, 260, 280, 80, 0x1a1a30)
      .setStrokeStyle(1, 0x333355);

    this.add.text(70, 232, '攻擊', {
      fontSize: '10px', color: '#888888', fontFamily: 'monospace',
    });
    this.atkText = this.add.text(70, 248, '', {
      fontSize: '18px', color: '#ff6644', fontFamily: 'monospace', fontStyle: 'bold',
    });

    this.add.text(200, 232, '生命', {
      fontSize: '10px', color: '#888888', fontFamily: 'monospace',
    });
    this.hpText = this.add.text(200, 248, '', {
      fontSize: '18px', color: '#44cc88', fontFamily: 'monospace', fontStyle: 'bold',
    });

    // Leader skill
    if (def.leaderSkill) {
      this.add.text(70, 275, `★ ${def.leaderSkill.name}`, {
        fontSize: '9px', color: '#ffdd44', fontFamily: 'monospace',
      });
      this.add.text(70, 288, def.leaderSkill.description, {
        fontSize: '8px', color: '#888888', fontFamily: 'monospace',
      });
    }

    // === EXP Bar ===
    this.add.text(GAME_WIDTH / 2, 320, '經驗', {
      fontSize: '10px', color: '#888888', fontFamily: 'monospace',
    }).setOrigin(0.5);

    this.add.rectangle(GAME_WIDTH / 2, 340, 240, 12, 0x222233)
      .setStrokeStyle(1, 0x333355);
    this.expBar = this.add.rectangle(GAME_WIDTH / 2 - 119, 340, 0, 10, 0x3498db)
      .setOrigin(0, 0.5);

    this.expText = this.add.text(GAME_WIDTH / 2, 356, '', {
      fontSize: '9px', color: '#aaaaaa', fontFamily: 'monospace',
    }).setOrigin(0.5);

    // === Gold ===
    this.goldText = this.add.text(GAME_WIDTH / 2, 385, '', {
      fontSize: '12px', color: '#f1c40f', fontFamily: 'monospace',
    }).setOrigin(0.5);

    // === Level Up Button ===
    this.costText = this.add.text(GAME_WIDTH / 2, 420, '', {
      fontSize: '10px', color: '#aaaaaa', fontFamily: 'monospace',
    }).setOrigin(0.5);

    this.levelUpBtn = this.add.text(GAME_WIDTH / 2, 455, '[ 升級 ]', {
      fontSize: '20px',
      color: '#ffcc00',
      fontFamily: 'monospace',
      fontStyle: 'bold',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    this.levelUpBtn.on('pointerover', () => {
      if (canLevelUp(inst, def.rarity, GameState.gold)) {
        this.levelUpBtn.setColor('#ffffff');
      }
    });
    this.levelUpBtn.on('pointerout', () => {
      this.refreshUI();
    });
    this.levelUpBtn.on('pointerdown', () => {
      if (!canLevelUp(inst, def.rarity, GameState.gold)) return;
      AudioManager.playSFX('button_click');

      const success = GameState.levelUpHero(this.heroId);
      if (success) {
        saveGame();
        this.refreshUI();

        // Level up flash
        const flash = this.add.text(GAME_WIDTH / 2, 195, '升級成功喵！', {
          fontSize: '16px',
          color: '#ffcc00',
          fontFamily: 'monospace',
          fontStyle: 'bold',
          stroke: '#000000',
          strokeThickness: 3,
        }).setOrigin(0.5);

        this.tweens.add({
          targets: flash,
          y: flash.y - 30,
          alpha: 0,
          duration: 1000,
          onComplete: () => flash.destroy(),
        });
      }
    });

    this.refreshUI();
  }

  private refreshUI(): void {
    const def = getHeroDef(this.heroId);
    if (!def) return;

    const inst = GameState.getHeroInstance(this.heroId);
    const atk = scaledAttack(def.baseAttack, inst.level);
    const hp = scaledHp(def.baseHp, inst.level);
    const isMax = inst.level >= MAX_LEVEL;

    this.levelText.setText(`Lv.${inst.level}${isMax ? ' 滿級' : ''}`);
    this.atkText.setText(`${atk}`);
    this.hpText.setText(`${hp}`);

    // EXP bar
    if (isMax) {
      this.expText.setText('滿級');
      this.expBar.setSize(238, 10);
      this.expBar.setFillStyle(0xffcc00);
    } else {
      const threshold = expThreshold(inst.level);
      const progress = Math.min(inst.exp / threshold, 1);
      this.expBar.setSize(Math.round(238 * progress), 10);
      this.expBar.setFillStyle(0x3498db);
      this.expText.setText(`${inst.exp} / ${threshold}`);
    }

    // Gold
    this.goldText.setText(`魚乾: ${GameState.gold}`);

    // Cost / button
    if (isMax) {
      this.costText.setText('已達最高等級');
      this.levelUpBtn.setAlpha(0.3);
      this.levelUpBtn.setColor('#666666');
    } else {
      const cost = levelUpGoldCost(inst.level, def.rarity);
      const canUp = canLevelUp(inst, def.rarity, GameState.gold);
      this.costText.setText(`升級需要: ${cost} 魚乾`);
      this.levelUpBtn.setAlpha(canUp ? 1 : 0.4);
      this.levelUpBtn.setColor(canUp ? '#ffcc00' : '#666666');
    }
  }
}
