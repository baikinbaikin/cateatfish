import Phaser from 'phaser';

export class CountdownBadge {
  private bg: Phaser.GameObjects.Rectangle;
  private text: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    this.bg = scene.add.rectangle(x, y, 20, 20, 0xcc4444)
      .setStrokeStyle(1, 0xff6666);

    this.text = scene.add.text(x, y, '0', {
      fontSize: '12px',
      color: '#ffffff',
      fontFamily: 'monospace',
      fontStyle: 'bold',
    }).setOrigin(0.5);
  }

  update(countdown: number): void {
    this.text.setText(`${countdown}`);

    // Urgent visual when countdown is low
    if (countdown <= 1) {
      this.bg.setFillStyle(0xff2222);
    } else {
      this.bg.setFillStyle(0xcc4444);
    }
  }

  destroy(): void {
    this.bg.destroy();
    this.text.destroy();
  }
}
