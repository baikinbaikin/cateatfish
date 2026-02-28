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
    this.text.setColor('#ffcc00');

    this.scene.tweens.add({
      targets: this.text,
      scaleX: 1,
      scaleY: 1,
      duration: 200,
      ease: 'Back.easeOut',
    });

    // Combo ≥ 3: horizontal light sweep
    if (comboCount >= 3) {
      const sweep = this.scene.add.rectangle(-50, 280, 80, 3, 0xffcc00);
      sweep.setAlpha(0.3);
      this.scene.tweens.add({
        targets: sweep,
        x: GAME_WIDTH + 50,
        duration: 300,
        onComplete: () => sweep.destroy(),
      });
    }

    // Combo ≥ 5: sparkle dots around text
    if (comboCount >= 5) {
      for (let i = 0; i < 4; i++) {
        const angle = (Math.PI * 2 * i) / 4;
        const radius = 40;
        const spark = this.scene.add.rectangle(
          GAME_WIDTH / 2 + Math.cos(angle) * radius,
          280 + Math.sin(angle) * radius,
          3, 3, 0xffffff,
        );
        this.scene.tweens.add({
          targets: spark,
          x: GAME_WIDTH / 2 + Math.cos(angle + 1) * radius,
          y: 280 + Math.sin(angle + 1) * radius,
          alpha: 0,
          duration: 600,
          onComplete: () => spark.destroy(),
        });
      }
    }

    // Combo ≥ 7: rainbow color cycle
    if (comboCount >= 7) {
      const colors = ['#ff4444', '#ff8800', '#ffcc00', '#44ff44', '#4488ff', '#aa44ff'];
      let colorIndex = 0;
      const colorCycle = this.scene.time.addEvent({
        delay: 100,
        repeat: 11,
        callback: () => {
          this.text.setColor(colors[colorIndex % colors.length]);
          colorIndex++;
        },
      });
      this.scene.time.delayedCall(1200, () => {
        colorCycle.destroy();
        this.text.setColor('#ffcc00');
      });
    }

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
