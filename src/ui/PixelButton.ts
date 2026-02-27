import Phaser from 'phaser';

export class PixelButton {
  private bg: Phaser.GameObjects.Rectangle;
  private text: Phaser.GameObjects.Text;
  private _enabled: boolean = true;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    label: string,
    width: number = 120,
    height: number = 36,
    onClick?: () => void,
  ) {
    this.bg = scene.add.rectangle(x, y, width, height, 0x445566)
      .setStrokeStyle(1, 0x667788)
      .setInteractive({ useHandCursor: true });

    this.text = scene.add.text(x, y, label, {
      fontSize: '14px',
      color: '#ffffff',
      fontFamily: 'monospace',
    }).setOrigin(0.5);

    this.bg.on('pointerover', () => {
      if (this._enabled) this.bg.setFillStyle(0x556677);
    });
    this.bg.on('pointerout', () => {
      if (this._enabled) this.bg.setFillStyle(0x445566);
    });

    if (onClick) {
      this.bg.on('pointerdown', () => {
        if (this._enabled) onClick();
      });
    }
  }

  setEnabled(enabled: boolean): void {
    this._enabled = enabled;
    this.bg.setAlpha(enabled ? 1 : 0.5);
    this.text.setAlpha(enabled ? 1 : 0.5);
  }

  destroy(): void {
    this.bg.destroy();
    this.text.destroy();
  }
}
