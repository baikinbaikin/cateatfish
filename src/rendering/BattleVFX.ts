import Phaser from 'phaser';
import { GAME_WIDTH } from '../constants';

// ── Screen Shake ──

export function screenShake(scene: Phaser.Scene, intensity: number = 0.003, duration: number = 80): void {
  scene.cameras.main.shake(duration, intensity);
}

// ── Attack Projectile ──

export interface ProjectileOptions {
  isAoE?: boolean;
  isCrit?: boolean;
}

export function animateProjectile(
  scene: Phaser.Scene,
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  color: number,
  options?: ProjectileOptions,
): Promise<void> {
  return new Promise((resolve) => {
    const size = options?.isCrit ? 8 : 6;
    const projectile = scene.add.circle(fromX, fromY, size / 2, color);
    projectile.setAlpha(0.9);

    // Trail particles
    const trailInterval = scene.time.addEvent({
      delay: 40,
      repeat: 4,
      callback: () => {
        const trailSize = 2 + Math.floor(Math.random() * 2);
        const trail = scene.add.rectangle(projectile.x, projectile.y, trailSize, trailSize, color);
        trail.setAlpha(0.7);
        scene.tweens.add({
          targets: trail,
          alpha: 0,
          scaleX: 0,
          scaleY: 0,
          duration: 150,
          onComplete: () => trail.destroy(),
        });
      },
    });

    // Projectile flight
    scene.tweens.add({
      targets: projectile,
      x: toX,
      y: toY,
      duration: 200,
      ease: 'Cubic.easeIn',
      onComplete: () => {
        trailInterval.destroy();

        // Impact flash
        const flash = scene.add.circle(toX, toY, 8, 0xffffff);
        flash.setAlpha(0.8);
        scene.tweens.add({
          targets: flash,
          alpha: 0,
          scaleX: 2,
          scaleY: 2,
          duration: 100,
          onComplete: () => flash.destroy(),
        });

        projectile.destroy();
        resolve();
      },
    });
  });
}

// ── AoE Projectile Split ──

export async function animateAoEProjectiles(
  scene: Phaser.Scene,
  fromX: number,
  fromY: number,
  targets: { x: number; y: number }[],
  color: number,
): Promise<void> {
  if (targets.length === 0) return;

  // Fire to first target
  await animateProjectile(scene, fromX, fromY, targets[0].x, targets[0].y, color, { isAoE: true });

  // Split to remaining targets simultaneously
  if (targets.length > 1) {
    const splitPromises = targets.slice(1).map((target) => {
      return animateProjectile(scene, targets[0].x, targets[0].y, target.x, target.y, color);
    });
    await Promise.all(splitPromises);
  }
}

// ── Impact Flash (used on hit) ──

export function spawnImpactFlash(scene: Phaser.Scene, x: number, y: number): void {
  const flash = scene.add.circle(x, y, 10, 0xffffff);
  flash.setAlpha(0.6);
  scene.tweens.add({
    targets: flash,
    alpha: 0,
    scaleX: 1.5,
    scaleY: 1.5,
    duration: 100,
    onComplete: () => flash.destroy(),
  });
}

// ── Heal Ring ──

export function animateHealRing(scene: Phaser.Scene, x: number, y: number): void {
  const ring = scene.add.circle(x, y, 16, 0x2ecc71);
  ring.setFillStyle(0x2ecc71, 0);
  ring.setStrokeStyle(2, 0x2ecc71);
  ring.setAlpha(0.8);

  scene.tweens.add({
    targets: ring,
    scaleX: 2,
    scaleY: 2,
    alpha: 0,
    duration: 300,
    onComplete: () => ring.destroy(),
  });
}

// ── Heal Particles (rising sparkles) ──

export function spawnHealParticles(scene: Phaser.Scene, x: number, y: number): void {
  const count = 8;
  for (let i = 0; i < count; i++) {
    const offsetX = (Math.random() - 0.5) * 24;
    const size = 2 + Math.floor(Math.random() * 2);
    const isWhite = Math.random() > 0.5;
    const color = isWhite ? 0xffffff : 0x2ecc71;
    const px = scene.add.rectangle(x + offsetX, y, size, size, color);
    px.setAlpha(0.8);

    scene.tweens.add({
      targets: px,
      y: y - 25 - Math.random() * 10,
      alpha: 0,
      duration: 400 + Math.random() * 200,
      ease: 'Power1',
      onComplete: () => px.destroy(),
    });
  }
}

// ── Hero Hit Red Flash ──

export function spawnHeroHitFlash(scene: Phaser.Scene, x: number, y: number): void {
  const flash = scene.add.rectangle(x, y, 32, 32, 0xff0000);
  flash.setAlpha(0.4);

  scene.tweens.add({
    targets: flash,
    alpha: 0,
    duration: 150,
    onComplete: () => flash.destroy(),
  });
}

// ── Wave Transition ──

export function animateWaveTransition(
  scene: Phaser.Scene,
  wave: number,
  total: number,
): Promise<void> {
  return new Promise((resolve) => {
    const text = scene.add.text(GAME_WIDTH / 2, 180, `第 ${wave + 1}/${total} 波`, {
      fontSize: '22px',
      color: '#ffffff',
      fontFamily: 'monospace',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 4,
    }).setOrigin(0.5).setScale(2).setDepth(100);

    // Bounce in
    scene.tweens.add({
      targets: text,
      scaleX: 1,
      scaleY: 1,
      duration: 300,
      ease: 'Back.easeOut',
    });

    // Horizontal sweep lines
    for (let i = 0; i < 2; i++) {
      const line = scene.add.rectangle(-100, 180 + (i === 0 ? -15 : 15), 120, 2, 0xffffff);
      line.setAlpha(0.4).setDepth(100);

      scene.tweens.add({
        targets: line,
        x: GAME_WIDTH + 100,
        duration: 400,
        delay: i * 100,
        onComplete: () => line.destroy(),
      });
    }

    // Fade out after delay
    scene.time.delayedCall(600, () => {
      scene.tweens.add({
        targets: text,
        alpha: 0,
        duration: 300,
        onComplete: () => {
          text.destroy();
          resolve();
        },
      });
    });
  });
}

// ── Enrage Shockwave ──

export function animateEnrageShockwave(scene: Phaser.Scene, x: number, y: number): void {
  const ring = scene.add.circle(x, y, 20, 0xcc0000);
  ring.setFillStyle(0xcc0000, 0);
  ring.setStrokeStyle(3, 0xcc0000);
  ring.setAlpha(0.8);

  scene.tweens.add({
    targets: ring,
    scaleX: 3,
    scaleY: 3,
    alpha: 0,
    duration: 400,
    onComplete: () => ring.destroy(),
  });

  // Red particle burst
  const count = 10;
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count;
    const speed = 20 + Math.random() * 15;
    const px = scene.add.rectangle(x, y, 3, 3, 0xff4444);

    scene.tweens.add({
      targets: px,
      x: x + Math.cos(angle) * speed,
      y: y + Math.sin(angle) * speed,
      alpha: 0,
      duration: 300 + Math.random() * 200,
      onComplete: () => px.destroy(),
    });
  }
}

// ── Bomb Explosion Effect ──

export function animateBombExplosion(scene: Phaser.Scene, x: number, y: number, color: number): void {
  // Shockwave ring
  const ring = scene.add.circle(x, y, 20, color);
  ring.setFillStyle(color, 0);
  ring.setStrokeStyle(2, 0xffffff);
  ring.setAlpha(0.9);

  scene.tweens.add({
    targets: ring,
    scaleX: 2.5,
    scaleY: 2.5,
    alpha: 0,
    duration: 300,
    onComplete: () => ring.destroy(),
  });

  // White flash
  const flash = scene.add.circle(x, y, 15, 0xffffff);
  flash.setAlpha(0.7);
  scene.tweens.add({
    targets: flash,
    alpha: 0,
    scaleX: 2,
    scaleY: 2,
    duration: 200,
    onComplete: () => flash.destroy(),
  });

  // Extra particles
  const count = 20;
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count;
    const speed = 30 + Math.random() * 40;
    const size = 2 + Math.floor(Math.random() * 3);
    const px = scene.add.rectangle(x, y, size, size, color);

    scene.tweens.add({
      targets: px,
      x: x + Math.cos(angle) * speed,
      y: y + Math.sin(angle) * speed + 8,
      alpha: 0,
      scaleX: 0,
      scaleY: 0,
      duration: 350 + Math.random() * 250,
      ease: 'Power2',
      onComplete: () => px.destroy(),
    });
  }
}
