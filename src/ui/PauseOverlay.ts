import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from '../constants';

export interface PauseOverlayCallbacks {
  onResume: () => void;
  onExit: () => void;
}

export class PauseOverlay {
  private container: Phaser.GameObjects.Container;

  constructor(scene: Phaser.Scene, callbacks: PauseOverlayCallbacks) {
    this.container = scene.add.container(0, 0).setDepth(1000).setVisible(false);

    // Full-screen semi-transparent backdrop
    const backdrop = scene.add.rectangle(
      GAME_WIDTH / 2, GAME_HEIGHT / 2,
      GAME_WIDTH, GAME_HEIGHT,
      0x000000, 0.6,
    ).setInteractive();
    this.container.add(backdrop);

    // Panel background
    const panelX = GAME_WIDTH / 2;
    const panelY = GAME_HEIGHT / 2;
    const panel = scene.add.rectangle(panelX, panelY, 200, 160, 0x222244)
      .setStrokeStyle(2, 0x4444aa);
    this.container.add(panel);

    // "PAUSED" title
    const title = scene.add.text(panelX, panelY - 45, 'PAUSED', {
      fontSize: '20px',
      color: '#ffffff',
      fontFamily: 'monospace',
      fontStyle: 'bold',
    }).setOrigin(0.5);
    this.container.add(title);

    // RESUME button
    const resumeBtn = scene.add.text(panelX, panelY + 5, '[ RESUME ]', {
      fontSize: '16px',
      color: '#2ecc71',
      fontFamily: 'monospace',
      fontStyle: 'bold',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    resumeBtn.on('pointerover', () => resumeBtn.setColor('#5dde9e'));
    resumeBtn.on('pointerout', () => resumeBtn.setColor('#2ecc71'));
    resumeBtn.on('pointerdown', () => callbacks.onResume());
    this.container.add(resumeBtn);

    // EXIT button
    const exitBtn = scene.add.text(panelX, panelY + 45, '[ EXIT ]', {
      fontSize: '16px',
      color: '#e74c3c',
      fontFamily: 'monospace',
      fontStyle: 'bold',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    exitBtn.on('pointerover', () => exitBtn.setColor('#f1948a'));
    exitBtn.on('pointerout', () => exitBtn.setColor('#e74c3c'));
    exitBtn.on('pointerdown', () => callbacks.onExit());
    this.container.add(exitBtn);
  }

  show(): void {
    this.container.setVisible(true);
  }

  hide(): void {
    this.container.setVisible(false);
  }

  destroy(): void {
    this.container.destroy();
  }
}
