import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from '../constants';
import { AudioManager } from '../audio/AudioManager';

export interface PauseOverlayCallbacks {
  onResume: () => void;
  onExit: () => void;
}

export class PauseOverlay {
  private container: Phaser.GameObjects.Container;
  private musicToggle!: Phaser.GameObjects.Text;
  private sfxToggle!: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene, callbacks: PauseOverlayCallbacks) {
    this.container = scene.add.container(0, 0).setDepth(1000).setVisible(false);

    // Full-screen semi-transparent backdrop
    const backdrop = scene.add.rectangle(
      GAME_WIDTH / 2, GAME_HEIGHT / 2,
      GAME_WIDTH, GAME_HEIGHT,
      0x000000, 0.6,
    ).setInteractive();
    this.container.add(backdrop);

    // Panel background (expanded height: 160→240)
    const panelX = GAME_WIDTH / 2;
    const panelY = GAME_HEIGHT / 2;
    const panel = scene.add.rectangle(panelX, panelY, 200, 240, 0x222244)
      .setStrokeStyle(2, 0x4444aa);
    this.container.add(panel);

    // "PAUSED" title
    const title = scene.add.text(panelX, panelY - 85, 'PAUSED', {
      fontSize: '20px',
      color: '#ffffff',
      fontFamily: 'monospace',
      fontStyle: 'bold',
    }).setOrigin(0.5);
    this.container.add(title);

    // Music toggle
    const musicLabel = scene.add.text(panelX - 70, panelY - 45, 'Music', {
      fontSize: '12px',
      color: '#aaaaaa',
      fontFamily: 'monospace',
    }).setOrigin(0, 0.5);
    this.container.add(musicLabel);

    this.musicToggle = scene.add.text(panelX + 50, panelY - 45, this.musicToggleText(), {
      fontSize: '12px',
      color: this.musicToggleColor(),
      fontFamily: 'monospace',
      fontStyle: 'bold',
    }).setOrigin(0, 0.5).setInteractive({ useHandCursor: true });

    this.musicToggle.on('pointerdown', () => {
      AudioManager.toggleMusic();
      this.updateToggles();
    });
    this.container.add(this.musicToggle);

    // SFX toggle
    const sfxLabel = scene.add.text(panelX - 70, panelY - 20, 'SFX', {
      fontSize: '12px',
      color: '#aaaaaa',
      fontFamily: 'monospace',
    }).setOrigin(0, 0.5);
    this.container.add(sfxLabel);

    this.sfxToggle = scene.add.text(panelX + 50, panelY - 20, this.sfxToggleText(), {
      fontSize: '12px',
      color: this.sfxToggleColor(),
      fontFamily: 'monospace',
      fontStyle: 'bold',
    }).setOrigin(0, 0.5).setInteractive({ useHandCursor: true });

    this.sfxToggle.on('pointerdown', () => {
      AudioManager.toggleSfx();
      this.updateToggles();
    });
    this.container.add(this.sfxToggle);

    // RESUME button
    const resumeBtn = scene.add.text(panelX, panelY + 25, '[ RESUME ]', {
      fontSize: '16px',
      color: '#2ecc71',
      fontFamily: 'monospace',
      fontStyle: 'bold',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    resumeBtn.on('pointerover', () => resumeBtn.setColor('#5dde9e'));
    resumeBtn.on('pointerout', () => resumeBtn.setColor('#2ecc71'));
    resumeBtn.on('pointerdown', () => {
      AudioManager.playSFX('button_click');
      callbacks.onResume();
    });
    this.container.add(resumeBtn);

    // EXIT button
    const exitBtn = scene.add.text(panelX, panelY + 65, '[ EXIT ]', {
      fontSize: '16px',
      color: '#e74c3c',
      fontFamily: 'monospace',
      fontStyle: 'bold',
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    exitBtn.on('pointerover', () => exitBtn.setColor('#f1948a'));
    exitBtn.on('pointerout', () => exitBtn.setColor('#e74c3c'));
    exitBtn.on('pointerdown', () => {
      AudioManager.playSFX('button_click');
      callbacks.onExit();
    });
    this.container.add(exitBtn);
  }

  show(): void {
    this.updateToggles();
    this.container.setVisible(true);
  }

  hide(): void {
    this.container.setVisible(false);
  }

  destroy(): void {
    this.container.destroy();
  }

  private updateToggles(): void {
    this.musicToggle.setText(this.musicToggleText());
    this.musicToggle.setColor(this.musicToggleColor());
    this.sfxToggle.setText(this.sfxToggleText());
    this.sfxToggle.setColor(this.sfxToggleColor());
  }

  private musicToggleText(): string {
    return AudioManager.isMusicMuted ? '[OFF]' : '[ON]';
  }

  private musicToggleColor(): string {
    return AudioManager.isMusicMuted ? '#e74c3c' : '#2ecc71';
  }

  private sfxToggleText(): string {
    return AudioManager.isSfxMuted ? '[OFF]' : '[ON]';
  }

  private sfxToggleColor(): string {
    return AudioManager.isSfxMuted ? '#e74c3c' : '#2ecc71';
  }
}
