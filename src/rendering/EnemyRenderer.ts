import Phaser from 'phaser';
import { BattleEnemy } from '../battle/BattleManager';
import { GAME_WIDTH } from '../constants';
import { HealthBar } from '../ui/HealthBar';
import { CountdownBadge } from '../ui/CountdownBadge';

interface EnemyDisplay {
  container: Phaser.GameObjects.Container;
  sprite: Phaser.GameObjects.Sprite;
  nameText: Phaser.GameObjects.Text;
  healthBar: HealthBar;
  countdownBadge: CountdownBadge;
  idleTween?: Phaser.Tweens.Tween;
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

      // Determine texture key from defId
      const textureKey = this.scene.textures.exists(`enemy_${enemy.defId}`)
        ? `enemy_${enemy.defId}`
        : 'enemy_default';

      const isBoss = enemy.isBoss;
      const size = isBoss ? 48 : 32;
      const sprite = this.scene.add.sprite(x, y, textureKey);
      sprite.setDisplaySize(size, size);
      if (isBoss) {
        sprite.setScale(1.3);
      }

      // Name
      const nameText = this.scene.add.text(x, y - (isBoss ? 40 : 28), enemy.name, {
        fontSize: '8px',
        color: '#cccccc',
        fontFamily: 'monospace',
      }).setOrigin(0.5);

      // HP bar
      const healthBar = new HealthBar(this.scene, x - 20, y + (isBoss ? 36 : 24), 40, 4);
      healthBar.update(enemy.hp, enemy.maxHp);

      // Countdown badge
      const countdownBadge = new CountdownBadge(this.scene, x + 24, y - 20);
      countdownBadge.update(enemy.countdown);

      container.add([sprite, nameText]);

      // Idle floating animation
      const idleTween = this.scene.tweens.add({
        targets: sprite,
        y: y - 2,
        duration: 1500,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });

      this.displays.set(enemy.id, {
        container,
        sprite,
        nameText,
        healthBar,
        countdownBadge,
        idleTween,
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
      display.sprite.setTint(0xcc0000);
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
    display.sprite.setTint(0xcc0000);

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
      // White flash
      display.sprite.setTint(0xffffff);
      this.scene.time.delayedCall(50, () => {
        // Restore tint (keep red if enraged)
        if (display.sprite.getData('enraged')) {
          display.sprite.setTint(0xcc0000);
        } else {
          display.sprite.clearTint();
        }
      });

      // Knockback
      this.scene.tweens.add({
        targets: display.sprite,
        x: display.sprite.x + 5,
        duration: 50,
        yoyo: true,
        repeat: 2,
        onComplete: () => resolve(),
      });

      // Impact sparks
      this.spawnImpactSparks(display.sprite.x, display.sprite.y);
    });
  }

  async animateDeath(enemyId: string): Promise<void> {
    const display = this.displays.get(enemyId);
    if (!display) return;

    // Stop idle tween
    if (display.idleTween) {
      display.idleTween.stop();
    }

    return new Promise((resolve) => {
      // White flash
      display.sprite.setTint(0xffffff);

      // Shake
      this.scene.tweens.add({
        targets: display.sprite,
        x: display.sprite.x + 3,
        duration: 50,
        yoyo: true,
        repeat: 3,
      });

      // Expand and fade after shake
      this.scene.time.delayedCall(150, () => {
        display.sprite.clearTint();

        // Death particles
        this.spawnDeathParticles(display.sprite.x, display.sprite.y, display.sprite.tintTopLeft || 0x888888);

        this.scene.tweens.add({
          targets: [display.sprite, display.nameText],
          alpha: 0,
          scaleX: 1.5,
          scaleY: 1.5,
          duration: 400,
          ease: 'Power2',
          onComplete: () => resolve(),
        });
      });
    });
  }

  private spawnImpactSparks(x: number, y: number): void {
    const count = 5;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5;
      const speed = 15 + Math.random() * 15;
      const size = 2 + Math.floor(Math.random() * 2);
      const color = Math.random() > 0.5 ? 0xffffff : 0xffcc00;
      const px = this.scene.add.rectangle(x, y, size, size, color);

      this.scene.tweens.add({
        targets: px,
        x: x + Math.cos(angle) * speed,
        y: y + Math.sin(angle) * speed,
        alpha: 0,
        scaleX: 0,
        scaleY: 0,
        duration: 200 + Math.random() * 100,
        ease: 'Power2',
        onComplete: () => px.destroy(),
      });
    }
  }

  private spawnDeathParticles(x: number, y: number, color: number): void {
    const count = 14;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count;
      const speed = 25 + Math.random() * 30;
      const useCross = i % 3 === 0; // every 3rd particle is a cross (+)

      if (useCross) {
        // Cross-shaped particle (two perpendicular rects)
        const h = this.scene.add.rectangle(x, y, 5, 1, color);
        const v = this.scene.add.rectangle(x, y, 1, 5, color);
        const crossTween = {
          x: x + Math.cos(angle) * speed,
          y: y + Math.sin(angle) * speed + 10,
          alpha: 0,
          angle: 180,
          duration: 400 + Math.random() * 200,
          ease: 'Power2' as const,
        };
        this.scene.tweens.add({ targets: h, ...crossTween, onComplete: () => h.destroy() });
        this.scene.tweens.add({ targets: v, ...crossTween, onComplete: () => v.destroy() });
      } else {
        const size = 2 + Math.floor(Math.random() * 2);
        const px = this.scene.add.rectangle(x, y, size, size, color);
        this.scene.tweens.add({
          targets: px,
          x: x + Math.cos(angle) * speed,
          y: y + Math.sin(angle) * speed + 10,
          alpha: 0,
          scaleX: 0,
          scaleY: 0,
          duration: 400 + Math.random() * 200,
          ease: 'Power2',
          onComplete: () => px.destroy(),
        });
      }
    }
  }

  private clearAll(): void {
    for (const display of this.displays.values()) {
      if (display.idleTween) display.idleTween.stop();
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
