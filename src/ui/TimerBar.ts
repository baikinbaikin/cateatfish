import Phaser from 'phaser';
import { GAME_WIDTH } from '../constants';

const BAR_WIDTH = GAME_WIDTH - 40;
const BAR_HEIGHT = 8;
const BAR_X = 20;
const BAR_Y = 620;

export class TimerBar {
  private bg: Phaser.GameObjects.Rectangle;
  private fill: Phaser.GameObjects.Rectangle;
  private visible: boolean = false;

  constructor(scene: Phaser.Scene) {
    this.bg = scene.add.rectangle(BAR_X, BAR_Y, BAR_WIDTH, BAR_HEIGHT, 0x333333)
      .setOrigin(0, 0.5);

    this.fill = scene.add.rectangle(BAR_X, BAR_Y, BAR_WIDTH, BAR_HEIGHT, 0x2ecc71)
      .setOrigin(0, 0.5);

    this.setVisible(false);
  }

  setVisible(visible: boolean): void {
    this.visible = visible;
    this.bg.setVisible(visible);
    this.fill.setVisible(visible);
  }

  /** Update the timer bar. progress = 0 (full) to 1 (empty). */
  update(progress: number): void {
    if (!this.visible) this.setVisible(true);

    const remaining = 1 - progress;
    this.fill.width = BAR_WIDTH * remaining;

    // Color: green → yellow → red
    if (remaining > 0.5) {
      this.fill.setFillStyle(0x2ecc71); // green
    } else if (remaining > 0.25) {
      this.fill.setFillStyle(0xf1c40f); // yellow
    } else {
      this.fill.setFillStyle(0xe74c3c); // red
    }
  }

  hide(): void {
    this.setVisible(false);
  }

  destroy(): void {
    this.bg.destroy();
    this.fill.destroy();
  }
}
