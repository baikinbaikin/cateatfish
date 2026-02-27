import Phaser from 'phaser';
import { ANIM_SWAP, ANIM_DESTROY, ANIM_DROP, ANIM_FILL, TILE_SIZE } from '../constants';

export function animateSwap(
  scene: Phaser.Scene,
  spriteA: Phaser.GameObjects.Sprite,
  spriteB: Phaser.GameObjects.Sprite,
  targetAx: number,
  targetAy: number,
  targetBx: number,
  targetBy: number,
): Promise<void> {
  return new Promise((resolve) => {
    let done = 0;
    const onComplete = () => {
      done++;
      if (done >= 2) resolve();
    };

    scene.tweens.add({
      targets: spriteA,
      x: targetAx,
      y: targetAy,
      duration: ANIM_SWAP,
      ease: 'Power2',
      onComplete,
    });

    scene.tweens.add({
      targets: spriteB,
      x: targetBx,
      y: targetBy,
      duration: ANIM_SWAP,
      ease: 'Power2',
      onComplete,
    });
  });
}

export function animateMatchHighlight(
  scene: Phaser.Scene,
  sprites: Phaser.GameObjects.Sprite[],
): Promise<void> {
  return new Promise((resolve) => {
    if (sprites.length === 0) {
      resolve();
      return;
    }

    // Flash matched gems
    for (const sprite of sprites) {
      scene.tweens.add({
        targets: sprite,
        alpha: 0.5,
        duration: 100,
        yoyo: true,
        repeat: 1,
      });
    }

    scene.time.delayedCall(250, resolve);
  });
}

export function animateDestroy(
  scene: Phaser.Scene,
  sprites: Phaser.GameObjects.Sprite[],
): Promise<void> {
  return new Promise((resolve) => {
    if (sprites.length === 0) {
      resolve();
      return;
    }

    let done = 0;
    for (const sprite of sprites) {
      scene.tweens.add({
        targets: sprite,
        scaleX: 0,
        scaleY: 0,
        alpha: 0,
        duration: ANIM_DESTROY,
        ease: 'Power2',
        onComplete: () => {
          sprite.destroy();
          done++;
          if (done >= sprites.length) resolve();
        },
      });
    }
  });
}

export function animateDrop(
  scene: Phaser.Scene,
  sprite: Phaser.GameObjects.Sprite,
  targetY: number,
  rowDistance: number,
): Promise<void> {
  return new Promise((resolve) => {
    scene.tweens.add({
      targets: sprite,
      y: targetY,
      duration: ANIM_DROP * rowDistance,
      ease: 'Bounce.easeOut',
      onComplete: () => resolve(),
    });
  });
}

export function animateFillIn(
  scene: Phaser.Scene,
  sprite: Phaser.GameObjects.Sprite,
  targetY: number,
  rowDistance: number,
): Promise<void> {
  // Start above the board
  sprite.y = targetY - rowDistance * TILE_SIZE;
  sprite.alpha = 0;

  return new Promise((resolve) => {
    scene.tweens.add({
      targets: sprite,
      y: targetY,
      alpha: 1,
      duration: ANIM_FILL * rowDistance,
      ease: 'Bounce.easeOut',
      onComplete: () => resolve(),
    });
  });
}
