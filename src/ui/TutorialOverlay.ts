import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, TILE_SIZE } from '../constants';
import { BoardRenderer } from '../rendering/BoardRenderer';

export interface TutorialCallbacks {
  onComplete: () => void;
  onSkip: () => void;
  onStepAdvance: (from: number, to: number) => void;
}

export class TutorialOverlay {
  private scene: Phaser.Scene;
  private boardRenderer: BoardRenderer;
  private callbacks: TutorialCallbacks;
  private container: Phaser.GameObjects.Container;

  constructor(scene: Phaser.Scene, boardRenderer: BoardRenderer, callbacks: TutorialCallbacks) {
    this.scene = scene;
    this.boardRenderer = boardRenderer;
    this.callbacks = callbacks;
    this.container = scene.add.container(0, 0).setDepth(1000).setVisible(false);
  }

  show(step: 1 | 2 | 3): void {
    this.clearStep();
    this.container.setVisible(true);

    if (step === 1) this.buildStep1();
    else if (step === 2) this.buildStep2();
    else if (step === 3) this.buildStep3();
  }

  hide(): void {
    this.container.setVisible(false);
    this.clearStep();
  }

  destroy(): void {
    this.container.destroy();
  }

  private clearStep(): void {
    this.container.removeAll(true);
  }

  private buildStep1(): void {
    // Dark overlay — NOT interactive, lets pointer through to board
    const backdrop = this.scene.add.rectangle(
      GAME_WIDTH / 2, GAME_HEIGHT / 2,
      GAME_WIDTH, GAME_HEIGHT,
      0x000000, 0.6,
    );
    this.container.add(backdrop);

    // Skip button (always visible)
    this.addSkipButton();

    // Title text
    const title = this.scene.add.text(GAME_WIDTH / 2, 280, '選取並滑動交換寶石喵', {
      fontSize: '14px',
      fontFamily: 'monospace',
      fontStyle: 'bold',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 3,
    }).setOrigin(0.5);
    this.container.add(title);

    // Highlight tiles (2,3) and (3,3)
    this.addHighlight(2, 3);
    this.addHighlight(3, 3);

    // Arrow pointing down from (2,3) to (3,3)
    const posFrom = this.boardRenderer.tileToScreen(2, 3);
    this.addArrow(posFrom.x + TILE_SIZE / 2 + 5, posFrom.y, 'down');
  }

  private buildStep2(): void {
    // Full-screen interactive overlay — blocks all board input
    const backdrop = this.scene.add.rectangle(
      GAME_WIDTH / 2, GAME_HEIGHT / 2,
      GAME_WIDTH, GAME_HEIGHT,
      0x000000, 0.6,
    ).setInteractive();
    this.container.add(backdrop);

    // Click anywhere to continue
    backdrop.on('pointerdown', () => {
      this.callbacks.onStepAdvance(2, 3);
    });

    // Skip button
    this.addSkipButton();

    // Title
    const title = this.scene.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 30, '三顆同色 = 消除配對喵！', {
      fontSize: '14px',
      fontFamily: 'monospace',
      fontStyle: 'bold',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 3,
    }).setOrigin(0.5);
    this.container.add(title);

    // Subtitle
    const subtitle = this.scene.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2, '配對的寶石會消除並造成傷害', {
      fontSize: '11px',
      fontFamily: 'monospace',
      color: '#cccccc',
      stroke: '#000000',
      strokeThickness: 2,
    }).setOrigin(0.5);
    this.container.add(subtitle);

    // "Click to continue" prompt with alpha pulsing
    const prompt = this.scene.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 40, '點擊繼續', {
      fontSize: '12px',
      fontFamily: 'monospace',
      color: '#ffdd44',
      stroke: '#000000',
      strokeThickness: 2,
    }).setOrigin(0.5);
    this.container.add(prompt);

    this.scene.tweens.add({
      targets: prompt,
      alpha: { from: 1, to: 0.3 },
      duration: 600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  private buildStep3(): void {
    // Dark overlay — NOT interactive
    const backdrop = this.scene.add.rectangle(
      GAME_WIDTH / 2, GAME_HEIGHT / 2,
      GAME_WIDTH, GAME_HEIGHT,
      0x000000, 0.6,
    );
    this.container.add(backdrop);

    // Skip button
    this.addSkipButton();

    // Title
    const title = this.scene.add.text(GAME_WIDTH / 2, 280, '5 秒內繼續配對 = 連鎖喵！', {
      fontSize: '14px',
      fontFamily: 'monospace',
      fontStyle: 'bold',
      color: '#ffffff',
      stroke: '#000000',
      strokeThickness: 3,
    }).setOrigin(0.5);
    this.container.add(title);

    // Subtitle
    const subtitle = this.scene.add.text(GAME_WIDTH / 2, 298, '連鎖越多，傷害越高！', {
      fontSize: '11px',
      fontFamily: 'monospace',
      color: '#cccccc',
      stroke: '#000000',
      strokeThickness: 2,
    }).setOrigin(0.5);
    this.container.add(subtitle);

    // Highlight tiles (5,3) and (5,4)
    this.addHighlight(5, 3);
    this.addHighlight(5, 4);

    // Arrow pointing right from (5,3) to (5,4)
    const posFrom = this.boardRenderer.tileToScreen(5, 3);
    this.addArrow(posFrom.x, posFrom.y + TILE_SIZE / 2 + 5, 'right');
  }

  private addHighlight(row: number, col: number): void {
    const pos = this.boardRenderer.tileToScreen(row, col);
    const highlight = this.scene.add.rectangle(
      pos.x, pos.y,
      TILE_SIZE - 2, TILE_SIZE - 2,
    ).setStrokeStyle(3, 0xffdd44).setFillStyle(0xffdd44, 0.1);
    this.container.add(highlight);

    // Pulsing alpha animation
    this.scene.tweens.add({
      targets: highlight,
      alpha: { from: 0.3, to: 1 },
      duration: 600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  private addArrow(x: number, y: number, direction: 'down' | 'right'): void {
    let triangle: Phaser.GameObjects.Triangle;

    if (direction === 'down') {
      // Triangle pointing down
      triangle = this.scene.add.triangle(x, y, 0, 0, 16, 0, 8, 12, 0xffdd44);
    } else {
      // Triangle pointing right
      triangle = this.scene.add.triangle(x, y, 0, 0, 0, 16, 12, 8, 0xffdd44);
    }
    this.container.add(triangle);

    // Bouncing animation
    const prop = direction === 'down' ? 'y' : 'x';
    const offset = direction === 'down' ? y + 8 : x + 8;
    this.scene.tweens.add({
      targets: triangle,
      [prop]: offset,
      duration: 500,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  private addSkipButton(): void {
    const skipBtn = this.scene.add.text(GAME_WIDTH - 10, 50, '[ 跳過 ]', {
      fontSize: '12px',
      fontFamily: 'monospace',
      fontStyle: 'bold',
      color: '#aaaaaa',
      stroke: '#000000',
      strokeThickness: 2,
    }).setOrigin(1, 0).setInteractive({ useHandCursor: true });

    skipBtn.on('pointerover', () => skipBtn.setColor('#ffffff'));
    skipBtn.on('pointerout', () => skipBtn.setColor('#aaaaaa'));
    skipBtn.on('pointerdown', () => {
      this.callbacks.onSkip();
    });
    this.container.add(skipBtn);
  }
}
