import Phaser from 'phaser';
import { BattleEnemy } from '../battle/BattleManager';
import { GAME_WIDTH, GEM_COLOR_HEX } from '../constants';
import { HealthBar } from '../ui/HealthBar';
import { CountdownBadge } from '../ui/CountdownBadge';

interface EnemyDisplay {
  container: Phaser.GameObjects.Container;
  sprite: Phaser.GameObjects.Rectangle;
  nameText: Phaser.GameObjects.Text;
  healthBar: HealthBar;
  countdownBadge: CountdownBadge;
}

export class EnemyRenderer {
  private scene: Phaser.Scene;
  private displays: Map<string, EnemyDisplay> = new Map();

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  createEnemies(enemies: BattleEnemy[]): void {
    this.clearAll();

    const spacing = Math.min(90, (GAME_WIDTH - 40) / enemies.length);
    const startX = GAME_WIDTH / 2 - (enemies.length - 1) * spacing / 2;

    enemies.forEach((enemy, i) => {
      const x = startX + i * spacing;
      const y = 140;

      const container = this.scene.add.container(0, 0);

      // Enemy sprite (colored rectangle placeholder)
      const color = GEM_COLOR_HEX[enemy.color] ?? 0x555555;
      const sprite = this.scene.add.rectangle(x, y, 40, 40, color)
        .setStrokeStyle(1, 0xffffff);
      if (enemy.isBoss) {
        sprite.setScale(1.3);
      }

      // Name
      const nameText = this.scene.add.text(x, y - 32, enemy.name, {
        fontSize: '8px',
        color: '#cccccc',
        fontFamily: 'monospace',
      }).setOrigin(0.5);

      // HP bar
      const healthBar = new HealthBar(this.scene, x - 20, y + 28, 40, 4);
      healthBar.update(enemy.hp, enemy.maxHp);

      // Countdown badge
      const countdownBadge = new CountdownBadge(this.scene, x + 24, y - 20);
      countdownBadge.update(enemy.countdown);

      container.add([sprite, nameText]);

      this.displays.set(enemy.id, {
        container,
        sprite,
        nameText,
        healthBar,
        countdownBadge,
      });
    });
  }

  updateEnemy(enemy: BattleEnemy): void {
    const display = this.displays.get(enemy.id);
    if (!display) return;

    display.healthBar.update(enemy.hp, enemy.maxHp);
    display.countdownBadge.update(enemy.countdown);

    // Enraged boss: red tint
    if (enemy.enraged && enemy.hp > 0) {
      display.sprite.setFillStyle(0xcc0000);
    }

    // Fade out dead enemies
    if (enemy.hp <= 0) {
      display.sprite.setAlpha(0.3);
      display.nameText.setAlpha(0.3);
    }
  }

  async animateEnrage(enemyId: string): Promise<void> {
    const display = this.displays.get(enemyId);
    if (!display) return;

    // Red tint + scale pulse
    display.sprite.setFillStyle(0xcc0000);

    return new Promise((resolve) => {
      this.scene.tweens.add({
        targets: display.sprite,
        scaleX: 1.5,
        scaleY: 1.5,
        duration: 200,
        yoyo: true,
        repeat: 1,
        ease: 'Sine.easeInOut',
        onComplete: () => resolve(),
      });
    });
  }

  updateAll(enemies: BattleEnemy[]): void {
    for (const enemy of enemies) {
      this.updateEnemy(enemy);
    }
  }

  getEnemyPosition(enemyId: string): { x: number; y: number } | null {
    const display = this.displays.get(enemyId);
    if (!display) return null;
    return { x: display.sprite.x, y: display.sprite.y };
  }

  async animateHit(enemyId: string): Promise<void> {
    const display = this.displays.get(enemyId);
    if (!display) return;

    return new Promise((resolve) => {
      this.scene.tweens.add({
        targets: display.sprite,
        x: display.sprite.x + 5,
        duration: 50,
        yoyo: true,
        repeat: 2,
        onComplete: () => resolve(),
      });
    });
  }

  async animateDeath(enemyId: string): Promise<void> {
    const display = this.displays.get(enemyId);
    if (!display) return;

    return new Promise((resolve) => {
      this.scene.tweens.add({
        targets: [display.sprite, display.nameText],
        alpha: 0,
        scaleX: 0,
        scaleY: 0,
        duration: 300,
        ease: 'Power2',
        onComplete: () => resolve(),
      });
    });
  }

  private clearAll(): void {
    for (const display of this.displays.values()) {
      display.container.destroy();
      display.sprite.destroy();
      display.nameText.destroy();
      display.healthBar.destroy();
      display.countdownBadge.destroy();
    }
    this.displays.clear();
  }

  destroy(): void {
    this.clearAll();
  }
}
