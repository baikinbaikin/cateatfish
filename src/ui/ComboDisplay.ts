import Phaser from 'phaser';
import { GAME_WIDTH } from '../constants';

export class ComboDisplay {
  private scene: Phaser.Scene;
  private text: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.text = scene.add.text(GAME_WIDTH / 2, 280, '', {
      fontSize: '20px',
      color: '#ffcc00',
      fontFamily: 'monospace',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 3,
    }).setOrigin(0.5).setAlpha(0);
  }

  show(comboCount: number, multiplier: number): void {
    if (comboCount <= 1) return;

    this.text.setText(`${comboCount} COMBO x${multiplier.toFixed(2)}`);
    this.text.setAlpha(1);
    this.text.setScale(1.5);

    this.scene.tweens.add({
      targets: this.text,
      scaleX: 1,
      scaleY: 1,
      duration: 200,
      ease: 'Back.easeOut',
    });

    // Fade out after a delay
    this.scene.time.delayedCall(1200, () => {
      this.scene.tweens.add({
        targets: this.text,
        alpha: 0,
        duration: 300,
      });
    });
  }

  destroy(): void {
    this.text.destroy();
  }
}
