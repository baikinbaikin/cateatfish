import Phaser from 'phaser';
import { BattleHero } from '../battle/BattleManager';
import { GAME_WIDTH } from '../constants';
import { HealthBar } from '../ui/HealthBar';
import { HERO_DATABASE } from '../data/HeroDatabase';

interface HeroDisplay {
  sprite: Phaser.GameObjects.Sprite;
  nameText: Phaser.GameObjects.Text;
  healthBar: HealthBar;
  hpText: Phaser.GameObjects.Text;
}

export class HeroBattleRenderer {
  private scene: Phaser.Scene;
  private displays: Map<string, HeroDisplay> = new Map();

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  createHeroes(heroes: BattleHero[]): void {
    this.clearAll();

    const spacing = heroes.length <= 3 ? 100 : 70;
    const startX = heroes.length === 1
      ? GAME_WIDTH / 2
      : GAME_WIDTH / 2 - (heroes.length - 1) * spacing / 2;

    heroes.forEach((hero, i) => {
      const x = startX + i * spacing;
      const y = 250;

      // Determine texture key: hero_0 through hero_7 based on HERO_DATABASE index
      const heroIndex = HERO_DATABASE.findIndex((h) => h.id === hero.id);
      const textureKey = heroIndex >= 0 ? `hero_${heroIndex}` : 'hero_0';

      const sprite = this.scene.add.sprite(x, y, textureKey);
      sprite.setDisplaySize(32, 32);

      const nameText = this.scene.add.text(x, y - 24, hero.name, {
        fontSize: '9px',
        color: '#ffffff',
        fontFamily: 'monospace',
      }).setOrigin(0.5);

      const healthBar = new HealthBar(this.scene, x - 20, y + 24, 40, 4);
      healthBar.update(hero.hp, hero.maxHp);

      const hpText = this.scene.add.text(x, y + 32, `${hero.hp}`, {
        fontSize: '8px',
        color: '#aaaaaa',
        fontFamily: 'monospace',
      }).setOrigin(0.5);

      this.displays.set(hero.id, { sprite, nameText, healthBar, hpText });
    });
  }

  updateHero(hero: BattleHero): void {
    const display = this.displays.get(hero.id);
    if (!display) return;

    display.healthBar.update(hero.hp, hero.maxHp);
    display.hpText.setText(`${hero.hp}`);

    if (hero.hp <= 0) {
      display.sprite.setAlpha(0.3);
      display.nameText.setAlpha(0.3);
    }
  }

  updateAll(heroes: BattleHero[]): void {
    for (const hero of heroes) {
      this.updateHero(hero);
    }
  }

  async animateAttack(heroId: string): Promise<void> {
    const display = this.displays.get(heroId);
    if (!display) return;

    return new Promise((resolve) => {
      this.scene.tweens.add({
        targets: display.sprite,
        y: display.sprite.y - 10,
        duration: 100,
        yoyo: true,
        onComplete: () => resolve(),
      });
    });
  }

  getHeroPosition(heroId: string): { x: number; y: number } | null {
    const display = this.displays.get(heroId);
    if (!display) return null;
    return { x: display.sprite.x, y: display.sprite.y };
  }

  async animateHeal(heroId: string): Promise<void> {
    const display = this.displays.get(heroId);
    if (!display) return;

    return new Promise((resolve) => {
      // Green tint flash
      display.sprite.setTint(0x2ecc71);
      this.scene.time.delayedCall(200, () => {
        display.sprite.clearTint();
        resolve();
      });
    });
  }

  async animateHit(heroId: string): Promise<void> {
    const display = this.displays.get(heroId);
    if (!display) return;

    return new Promise((resolve) => {
      this.scene.tweens.add({
        targets: display.sprite,
        alpha: 0.3,
        duration: 100,
        yoyo: true,
        repeat: 1,
        onComplete: () => resolve(),
      });
    });
  }

  private clearAll(): void {
    for (const display of this.displays.values()) {
      display.sprite.destroy();
      display.nameText.destroy();
      display.healthBar.destroy();
      display.hpText.destroy();
    }
    this.displays.clear();
  }

  destroy(): void {
    this.clearAll();
  }
}
