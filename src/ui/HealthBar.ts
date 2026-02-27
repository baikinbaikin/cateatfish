import Phaser from 'phaser';

export class HealthBar {
  private bg: Phaser.GameObjects.Rectangle;
  private fill: Phaser.GameObjects.Rectangle;
  private maxWidth: number;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    width: number,
    height: number,
    color: number = 0x2ecc71,
  ) {
    this.maxWidth = width;

    this.bg = scene.add.rectangle(x, y, width, height, 0x333333)
      .setOrigin(0, 0.5);

    this.fill = scene.add.rectangle(x, y, width, height, color)
      .setOrigin(0, 0.5);
  }

  update(current: number, max: number): void {
    const ratio = Math.max(0, current / max);
    this.fill.width = this.maxWidth * ratio;

    // Color based on HP percentage
    if (ratio > 0.5) {
      this.fill.setFillStyle(0x2ecc71); // green
    } else if (ratio > 0.25) {
      this.fill.setFillStyle(0xf1c40f); // yellow
    } else {
      this.fill.setFillStyle(0xe74c3c); // red
    }
  }

  flash(scene: Phaser.Scene, color: number = 0xffffff): void {
    const originalColor = this.fill.fillColor;
    this.fill.setFillStyle(color);
    scene.time.delayedCall(150, () => {
      this.fill.setFillStyle(originalColor);
    });
  }

  destroy(): void {
    this.bg.destroy();
    this.fill.destroy();
  }
}
