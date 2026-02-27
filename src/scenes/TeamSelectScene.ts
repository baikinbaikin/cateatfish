import Phaser from 'phaser';
import { GAME_WIDTH, MAX_PARTY_SIZE, GEM_COLOR_HEX, GEM_COLOR_NAMES } from '../constants';
import { HERO_DATABASE } from '../data/HeroDatabase';
import { GameState } from '../data/GameState';
import { saveGame } from '../data/SaveManager';
import { AudioManager } from '../audio/AudioManager';
import { scaledAttack } from '../data/HeroInstance';

export class TeamSelectScene extends Phaser.Scene {
  private returnScene: string = 'MainCityScene';
  private partyIds: string[] = [];

  // UI elements
  private slotDisplays: Phaser.GameObjects.Container[] = [];
  private rosterCards: Map<string, Phaser.GameObjects.Container> = new Map();
  private partyCountText!: Phaser.GameObjects.Text;
  private confirmBtn!: Phaser.GameObjects.Text;

  constructor() {
    super({ key: 'TeamSelectScene' });
  }

  init(data: { returnScene?: string }): void {
    this.returnScene = data.returnScene ?? 'MainCityScene';
  }

  create(): void {
    // Reset instance state (Phaser reuses scene instances)
    this.slotDisplays = [];
    this.rosterCards = new Map();

    this.cameras.main.fadeIn(300, 0, 0, 0);
    AudioManager.playBGM('menu');

    // Load current party
    this.partyIds = [...GameState.selectedPartyIds];

    // === Zone A: Header (y=0~50) ===
    const backBtn = this.add.text(16, 18, '< 返回', {
      fontSize: '14px',
      color: '#aaaaaa',
      fontFamily: 'monospace',
    }).setInteractive({ useHandCursor: true });

    backBtn.on('pointerdown', () => {
      AudioManager.playSFX('button_click');
      this.goBack(false);
    });

    this.add.text(GAME_WIDTH / 2, 25, '編成隊伍', {
      fontSize: '18px',
      color: '#ffffff',
      fontFamily: 'monospace',
      fontStyle: 'bold',
    }).setOrigin(0.5);

    // === Zone B: Party Slots (y=50~150) ===
    this.partyCountText = this.add.text(GAME_WIDTH / 2, 60, '', {
      fontSize: '12px',
      color: '#aaaaaa',
      fontFamily: 'monospace',
    }).setOrigin(0.5);

    this.createSlots();

    // === Zone C: Hero Roster (y=150~540) ===
    this.add.text(GAME_WIDTH / 2, 158, '名單', {
      fontSize: '12px',
      color: '#888888',
      fontFamily: 'monospace',
    }).setOrigin(0.5);

    this.createRoster();

    // === Zone D: Footer (y=540~640) ===
    this.confirmBtn = this.add.text(GAME_WIDTH / 2, 570, '[ 確認 ]', {
      fontSize: '20px',
      color: '#ffcc00',
      fontFamily: 'monospace',
      fontStyle: 'bold',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    this.confirmBtn.on('pointerover', () => this.confirmBtn.setColor('#ffffff'));
    this.confirmBtn.on('pointerout', () => this.confirmBtn.setColor('#ffcc00'));
    this.confirmBtn.on('pointerdown', () => {
      AudioManager.playSFX('button_click');
      this.goBack(true);
    });

    this.add.text(GAME_WIDTH / 2, 600, '點擊加入/移除，位置 1 = 隊長', {
      fontSize: '9px',
      color: '#555555',
      fontFamily: 'monospace',
    }).setOrigin(0.5);

    this.refreshUI();
  }

  private createSlots(): void {
    const slotW = 56;
    const slotH = 70;
    const spacing = 66;
    const startX = GAME_WIDTH / 2 - (MAX_PARTY_SIZE - 1) * spacing / 2;
    const y = 110;

    for (let i = 0; i < MAX_PARTY_SIZE; i++) {
      const x = startX + i * spacing;
      const container = this.add.container(x, y);

      // Slot background
      const bg = this.add.rectangle(0, 0, slotW, slotH, 0x222233)
        .setStrokeStyle(1, 0x444466);
      container.add(bg);

      // Placeholder text
      const emptyText = this.add.text(0, 0, '--', {
        fontSize: '14px',
        color: '#333355',
        fontFamily: 'monospace',
      }).setOrigin(0.5).setName('emptyText');
      container.add(emptyText);

      // Hero color square (hidden initially)
      const heroSquare = this.add.rectangle(0, -12, 28, 28, 0x333333)
        .setVisible(false).setName('heroSquare');
      container.add(heroSquare);

      // Hero name
      const nameText = this.add.text(0, 12, '', {
        fontSize: '8px',
        color: '#ffffff',
        fontFamily: 'monospace',
      }).setOrigin(0.5).setName('nameText');
      container.add(nameText);

      // ATK text
      const atkText = this.add.text(0, 24, '', {
        fontSize: '7px',
        color: '#aaaaaa',
        fontFamily: 'monospace',
      }).setOrigin(0.5).setName('atkText');
      container.add(atkText);

      // Leader badge (slot 0 only)
      const leaderBadge = this.add.text(-22, -30, 'L', {
        fontSize: '10px',
        color: '#ffcc00',
        fontFamily: 'monospace',
        fontStyle: 'bold',
      }).setVisible(false).setName('leaderBadge');
      container.add(leaderBadge);

      // Make slot interactive to remove hero
      bg.setInteractive({ useHandCursor: true });
      const slotIndex = i;
      bg.on('pointerdown', () => {
        this.removeFromParty(slotIndex);
      });

      this.slotDisplays.push(container);
    }
  }

  private createRoster(): void {
    const cols = 2;
    const cardW = 155;
    const cardH = 85;
    const gapX = 10;
    const gapY = 8;
    const startX = GAME_WIDTH / 2 - (cols * cardW + (cols - 1) * gapX) / 2 + cardW / 2;
    const startY = 215;

    HERO_DATABASE.forEach((hero, index) => {
      const col = index % cols;
      const row = Math.floor(index / cols);
      const x = startX + col * (cardW + gapX);
      const y = startY + row * (cardH + gapY);

      const container = this.add.container(x, y);

      // Card background
      const bg = this.add.rectangle(0, 0, cardW, cardH, 0x2a2a40)
        .setStrokeStyle(1, 0x444466);
      container.add(bg);

      // Color indicator
      const colorHex = GEM_COLOR_HEX[hero.color] ?? 0x888888;
      const colorBar = this.add.rectangle(-cardW / 2 + 8, 0, 6, cardH - 8, colorHex);
      container.add(colorBar);

      // Hero name
      const nameText = this.add.text(-cardW / 2 + 20, -24, hero.name, {
        fontSize: '14px',
        color: '#ffffff',
        fontFamily: 'monospace',
        fontStyle: 'bold',
      }).setName('rosterName');
      container.add(nameText);

      // Stats
      const colorName = GEM_COLOR_NAMES[hero.color]?.toUpperCase() ?? '???';
      const inst = GameState.getHeroInstance(hero.id);
      const atk = scaledAttack(hero.baseAttack, inst.level);
      const statsText = this.add.text(-cardW / 2 + 20, -4, `Lv.${inst.level}  ${colorName}  ${atk}A  ${hero.baseHp}HP`, {
        fontSize: '9px',
        color: '#aaaaaa',
        fontFamily: 'monospace',
      }).setName('statsText');
      container.add(statsText);

      // Detail button
      const detailBtn = this.add.text(cardW / 2 - 8, cardH / 2 - 8, '詳情', {
        fontSize: '8px',
        color: '#44ccff',
        fontFamily: 'monospace',
      }).setOrigin(1, 1).setInteractive({ useHandCursor: true });
      detailBtn.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
        pointer.event.stopPropagation();
        AudioManager.playSFX('button_click');
        this.cameras.main.fadeOut(300, 0, 0, 0);
        this.cameras.main.once('camerafadeoutcomplete', () => {
          this.scene.start('HeroDetailScene', { heroId: hero.id, returnScene: 'TeamSelectScene' });
        });
      });
      container.add(detailBtn);

      // Leader skill name
      if (hero.leaderSkill) {
        const lsText = this.add.text(-cardW / 2 + 20, 14, `★ ${hero.leaderSkill.name}`, {
          fontSize: '9px',
          color: '#ffdd44',
          fontFamily: 'monospace',
        });
        container.add(lsText);

        const lsDesc = this.add.text(-cardW / 2 + 20, 28, hero.leaderSkill.description, {
          fontSize: '8px',
          color: '#888888',
          fontFamily: 'monospace',
        });
        container.add(lsDesc);
      }

      // "IN PARTY" overlay (shown when hero is selected)
      const inPartyText = this.add.text(cardW / 2 - 8, -cardH / 2 + 8, 'IN', {
        fontSize: '9px',
        color: '#00ff88',
        fontFamily: 'monospace',
        fontStyle: 'bold',
      }).setOrigin(1, 0).setVisible(false).setName('inPartyBadge');
      container.add(inPartyText);

      // Interactive
      bg.setInteractive({ useHandCursor: true });
      bg.on('pointerover', () => bg.setFillStyle(0x3a3a55));
      bg.on('pointerout', () => {
        const inParty = this.partyIds.includes(hero.id);
        bg.setFillStyle(inParty ? 0x2a3a2a : 0x2a2a40);
      });
      bg.on('pointerdown', () => {
        this.toggleHero(hero.id);
      });

      this.rosterCards.set(hero.id, container);
    });
  }

  private toggleHero(heroId: string): void {
    const index = this.partyIds.indexOf(heroId);
    if (index >= 0) {
      // Remove
      this.partyIds.splice(index, 1);
      AudioManager.playSFX('button_click');
    } else if (this.partyIds.length < MAX_PARTY_SIZE) {
      // Add
      this.partyIds.push(heroId);
      AudioManager.playSFX('button_click');
    }
    this.refreshUI();
  }

  private removeFromParty(slotIndex: number): void {
    if (slotIndex < this.partyIds.length) {
      this.partyIds.splice(slotIndex, 1);
      AudioManager.playSFX('button_click');
      this.refreshUI();
    }
  }

  private refreshUI(): void {
    // Update party count
    this.partyCountText.setText(`隊伍 (${this.partyIds.length}/${MAX_PARTY_SIZE})`);

    // Update slots
    for (let i = 0; i < MAX_PARTY_SIZE; i++) {
      const container = this.slotDisplays[i];
      const emptyText = container.getByName('emptyText') as Phaser.GameObjects.Text;
      const heroSquare = container.getByName('heroSquare') as Phaser.GameObjects.Rectangle;
      const nameText = container.getByName('nameText') as Phaser.GameObjects.Text;
      const atkText = container.getByName('atkText') as Phaser.GameObjects.Text;
      const leaderBadge = container.getByName('leaderBadge') as Phaser.GameObjects.Text;

      if (i < this.partyIds.length) {
        const heroDef = HERO_DATABASE.find((h) => h.id === this.partyIds[i]);
        if (heroDef) {
          emptyText.setVisible(false);
          heroSquare.setVisible(true);
          heroSquare.setFillStyle(GEM_COLOR_HEX[heroDef.color] ?? 0x888888);
          nameText.setText(heroDef.name);
          const slotInst = GameState.getHeroInstance(heroDef.id);
          atkText.setText(`Lv.${slotInst.level}`);

          // Leader badge + gold border for slot 0
          const isLeader = i === 0;
          leaderBadge.setVisible(isLeader);
          const bg = container.getAt(0) as Phaser.GameObjects.Rectangle;
          bg.setStrokeStyle(isLeader ? 2 : 1, isLeader ? 0xffcc00 : 0x444466);
        }
      } else {
        emptyText.setVisible(true);
        heroSquare.setVisible(false);
        nameText.setText('');
        atkText.setText('');
        leaderBadge.setVisible(false);
        const bg = container.getAt(0) as Phaser.GameObjects.Rectangle;
        bg.setStrokeStyle(1, 0x444466);
      }
    }

    // Update roster cards
    for (const [heroId, container] of this.rosterCards) {
      const inParty = this.partyIds.includes(heroId);
      const bg = container.getAt(0) as Phaser.GameObjects.Rectangle;
      bg.setFillStyle(inParty ? 0x2a3a2a : 0x2a2a40);
      bg.setStrokeStyle(1, inParty ? 0x44aa66 : 0x444466);
      const badge = container.getByName('inPartyBadge') as Phaser.GameObjects.Text;
      badge.setVisible(inParty);
    }

    // Update confirm button
    const canConfirm = this.partyIds.length > 0;
    this.confirmBtn.setAlpha(canConfirm ? 1 : 0.4);
  }

  private goBack(save: boolean): void {
    if (save && this.partyIds.length > 0) {
      GameState.selectedPartyIds = this.partyIds;
      saveGame();
    }
    this.cameras.main.fadeOut(300, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.start(this.returnScene);
    });
  }
}
