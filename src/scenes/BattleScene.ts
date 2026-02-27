import Phaser from 'phaser';
import { GAME_WIDTH } from '../constants';

export class BattleScene extends Phaser.Scene {
  private levelId: number = 1;

  constructor() {
    super({ key: 'BattleScene' });
  }

  init(data: { levelId?: number }): void {
    this.levelId = data.levelId ?? 1;
  }

  create(): void {
    // Placeholder battle screen
    this.add.text(GAME_WIDTH / 2, 30, `BATTLE - Level ${this.levelId}`, {
      fontSize: '16px',
      color: '#ffffff',
      fontFamily: 'monospace',
    }).setOrigin(0.5);

    // Placeholder board area
    this.add.rectangle(GAME_WIDTH / 2, 450, 280, 280, 0x222244).setStrokeStyle(1, 0x444488);

    this.add.text(GAME_WIDTH / 2, 450, 'Board Area\n(Phase 3)', {
      fontSize: '14px',
      color: '#666688',
      fontFamily: 'monospace',
      align: 'center',
    }).setOrigin(0.5);

    // Placeholder enemy area
    this.add.rectangle(GAME_WIDTH / 2, 150, 200, 100, 0x442222).setStrokeStyle(1, 0x884444);

    this.add.text(GAME_WIDTH / 2, 150, 'Enemy Area\n(Phase 4)', {
      fontSize: '14px',
      color: '#886666',
      fontFamily: 'monospace',
      align: 'center',
    }).setOrigin(0.5);

    // Temporary back button
    const backBtn = this.add.text(20, 10, '< EXIT', {
      fontSize: '12px',
      color: '#aaaaaa',
      fontFamily: 'monospace',
    }).setInteractive({ useHandCursor: true });

    backBtn.on('pointerdown', () => {
      this.scene.start('BattleResultScene', { victory: true, levelId: this.levelId });
    });
  }
}
