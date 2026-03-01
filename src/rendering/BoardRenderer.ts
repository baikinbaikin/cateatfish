import Phaser from 'phaser';
import { Board, ChainStep } from '../match3/Board';
import { TileData } from '../match3/Tile';
import { MatchGroup } from '../match3/MatchDetector';
import {
  BOARD_COLS, BOARD_ROWS, TILE_SIZE,
  BOARD_OFFSET_X, BOARD_OFFSET_Y,
  GEM_COLOR_NAMES,
} from '../constants';
import {
  animateSwap, animateMatchHighlight, animateDestroy,
  animateDrop, animateFillIn,
} from './GemAnimator';

export class BoardRenderer {
  private scene: Phaser.Scene;
  private board: Board;
  private spriteMap: Map<number, Phaser.GameObjects.Sprite> = new Map();
  private container: Phaser.GameObjects.Container;

  constructor(scene: Phaser.Scene, board: Board) {
    this.scene = scene;
    this.board = board;
    this.container = scene.add.container(0, 0);
  }

  /** Create sprites for all tiles on the board. */
  createSprites(): void {
    this.clearSprites();

    for (let r = 0; r < BOARD_ROWS; r++) {
      for (let c = 0; c < BOARD_COLS; c++) {
        const tile = this.board.getTile(r, c);
        if (tile) {
          this.createSpriteForTile(tile);
        }
      }
    }
  }

  private createSpriteForTile(tile: TileData): Phaser.GameObjects.Sprite {
    const { x, y } = this.tileToScreen(tile.row, tile.col);
    const textureKey = `gem_${GEM_COLOR_NAMES[tile.color]}`;
    const sprite = this.scene.add.sprite(x, y, textureKey);
    sprite.setDisplaySize(TILE_SIZE - 4, TILE_SIZE - 4);
    sprite.setData('tileId', tile.id);
    this.container.add(sprite);
    this.spriteMap.set(tile.id, sprite);

    if (tile.special === 'bomb') {
      this.addBombPulse(sprite);
    }

    return sprite;
  }

  /** Add pulsing glow animation to a bomb sprite. */
  private addBombPulse(sprite: Phaser.GameObjects.Sprite): void {
    if (sprite.getData('isBomb')) return;
    sprite.setData('isBomb', true);
    this.scene.tweens.add({
      targets: sprite,
      alpha: { from: 1, to: 0.6 },
      scaleX: { from: sprite.scaleX, to: sprite.scaleX * 1.15 },
      scaleY: { from: sprite.scaleY, to: sprite.scaleY * 1.15 },
      duration: 500,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  /** Apply persistent visual to a matched tile: semi-transparent + shrink pulse. */
  applyMatchedVisual(tile: TileData): void {
    const sprite = this.spriteMap.get(tile.id);
    if (!sprite || sprite.getData('isMatched')) return;
    sprite.setData('isMatched', true);
    sprite.setAlpha(0.45);
    this.scene.tweens.add({
      targets: sprite,
      scaleX: sprite.scaleX * 0.85,
      scaleY: sprite.scaleY * 0.85,
      duration: 400,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  /** Scan board for bomb tiles and add pulse effect to their sprites. */
  updateBombVisuals(): void {
    for (let r = 0; r < BOARD_ROWS; r++) {
      for (let c = 0; c < BOARD_COLS; c++) {
        const tile = this.board.getTile(r, c);
        if (tile && tile.special === 'bomb') {
          const sprite = this.spriteMap.get(tile.id);
          if (sprite) this.addBombPulse(sprite);
        }
      }
    }
  }

  tileToScreen(row: number, col: number): { x: number; y: number } {
    return {
      x: BOARD_OFFSET_X + col * TILE_SIZE + TILE_SIZE / 2,
      y: BOARD_OFFSET_Y + row * TILE_SIZE + TILE_SIZE / 2,
    };
  }

  screenToTile(screenX: number, screenY: number): { row: number; col: number } | null {
    const col = Math.floor((screenX - BOARD_OFFSET_X) / TILE_SIZE);
    const row = Math.floor((screenY - BOARD_OFFSET_Y) / TILE_SIZE);
    if (row < 0 || row >= BOARD_ROWS || col < 0 || col >= BOARD_COLS) return null;
    return { row, col };
  }

  getSpriteForTile(tile: TileData): Phaser.GameObjects.Sprite | undefined {
    return this.spriteMap.get(tile.id);
  }

  /** Animate swapping two tiles visually. */
  async animateSwap(tileA: TileData, tileB: TileData): Promise<void> {
    const spriteA = this.spriteMap.get(tileA.id);
    const spriteB = this.spriteMap.get(tileB.id);
    if (!spriteA || !spriteB) return;

    const posA = this.tileToScreen(tileA.row, tileA.col);
    const posB = this.tileToScreen(tileB.row, tileB.col);

    await animateSwap(
      this.scene,
      spriteA, spriteB,
      posA.x, posA.y,
      posB.x, posB.y,
    );
  }

  /** Highlight matched tiles. */
  async animateMatches(groups: MatchGroup[]): Promise<void> {
    const sprites: Phaser.GameObjects.Sprite[] = [];
    for (const group of groups) {
      for (const tile of group.tiles) {
        const sprite = this.spriteMap.get(tile.id);
        if (sprite) sprites.push(sprite);
      }
    }
    await animateMatchHighlight(this.scene, sprites);
  }

  /** Destroy matched tile sprites. */
  async animateDestroy(groups: MatchGroup[]): Promise<void> {
    const sprites: Phaser.GameObjects.Sprite[] = [];
    const gemColors = new Map<number, number>();
    for (const group of groups) {
      for (const tile of group.tiles) {
        const sprite = this.spriteMap.get(tile.id);
        if (sprite) {
          sprites.push(sprite);
          gemColors.set(tile.id, tile.color);
          this.spriteMap.delete(tile.id);
        }
      }
    }
    await animateDestroy(this.scene, sprites, gemColors);
  }

  /** Animate chain resolution: drops + fills. */
  async animateChainStep(step: ChainStep): Promise<void> {
    // Animate drops
    const dropPromises: Promise<void>[] = [];
    for (const drop of step.fillResult.drops) {
      const sprite = this.spriteMap.get(drop.tile.id);
      if (sprite) {
        const target = this.tileToScreen(drop.toRow, drop.tile.col);
        const distance = drop.toRow - drop.fromRow;
        dropPromises.push(animateDrop(this.scene, sprite, target.y, distance));
      }
    }
    await Promise.all(dropPromises);

    // Create and animate new tiles
    const fillPromises: Promise<void>[] = [];
    for (const tile of step.fillResult.newTiles) {
      const sprite = this.createSpriteForTile(tile);
      sprite.setAlpha(0); // prevent 1-frame flash before animateFillIn repositions
      const target = this.tileToScreen(tile.row, tile.col);
      fillPromises.push(animateFillIn(this.scene, sprite, target.y, tile.row + 1));
    }
    await Promise.all(fillPromises);
  }

  /** Full resolve animation: destroy matched → drop → fill → repeat for chains. */
  async animateFullResolve(
    initialMatches: MatchGroup[],
    chainSteps: ChainStep[],
  ): Promise<void> {
    // Destroy initial matches
    if (initialMatches.length > 0) {
      await this.animateMatches(initialMatches);
      await this.animateDestroy(initialMatches);
    }

    // Animate each chain step
    for (const step of chainSteps) {
      await this.animateChainStep(step);

      if (step.matches.length > 0) {
        await this.animateMatches(step.matches);
        await this.animateDestroy(step.matches);
      }
    }

    // Update bomb visuals for any newly spawned bombs
    this.updateBombVisuals();
  }

  private clearSprites(): void {
    for (const sprite of this.spriteMap.values()) {
      sprite.destroy();
    }
    this.spriteMap.clear();
  }

  destroy(): void {
    this.clearSprites();
    this.container.destroy();
  }
}
