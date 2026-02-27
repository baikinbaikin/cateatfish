import Phaser from 'phaser';
import { GAME_WIDTH, BOARD_OFFSET_X, BOARD_OFFSET_Y, TILE_SIZE, BOARD_COLS, BOARD_ROWS } from '../constants';
import { Board } from '../match3/Board';
import { TileData } from '../match3/Tile';
import { MatchGroup } from '../match3/MatchDetector';
import { ChainTimer } from '../match3/ChainTimer';
import { ComboTracker } from '../match3/ComboTracker';
import { BoardRenderer } from '../rendering/BoardRenderer';
import { TimerBar } from '../ui/TimerBar';
import { ComboDisplay } from '../ui/ComboDisplay';
import { EventBus } from '../utils/EventBus';

type BattlePhase = 'PLAYER' | 'RESOLVING' | 'ENEMY' | 'RESULT';

export class BattleScene extends Phaser.Scene {
  private levelId: number = 1;
  private board!: Board;
  private boardRenderer!: BoardRenderer;
  private chainTimer!: ChainTimer;
  private comboTracker!: ComboTracker;
  private timerBar!: TimerBar;
  private comboDisplay!: ComboDisplay;
  private phase: BattlePhase = 'PLAYER';

  // Touch/input state
  private selectedTile: TileData | null = null;
  private selectedHighlight: Phaser.GameObjects.Rectangle | null = null;
  private swipeStart: { x: number; y: number } | null = null;
  private inputLocked: boolean = false;

  // Accumulated matches during chain timer
  private pendingMatches: MatchGroup[] = [];

  constructor() {
    super({ key: 'BattleScene' });
  }

  init(data: { levelId?: number }): void {
    this.levelId = data.levelId ?? 1;
  }

  create(): void {
    this.phase = 'PLAYER';
    this.selectedTile = null;
    this.swipeStart = null;
    this.inputLocked = false;
    this.pendingMatches = [];

    // Title
    this.add.text(GAME_WIDTH / 2, 30, `BATTLE - Level ${this.levelId}`, {
      fontSize: '16px',
      color: '#ffffff',
      fontFamily: 'monospace',
    }).setOrigin(0.5);

    // Placeholder enemy area
    this.add.rectangle(GAME_WIDTH / 2, 150, 200, 100, 0x442222)
      .setStrokeStyle(1, 0x884444);
    this.add.text(GAME_WIDTH / 2, 150, 'Enemy Area\n(Phase 4)', {
      fontSize: '14px',
      color: '#886666',
      fontFamily: 'monospace',
      align: 'center',
    }).setOrigin(0.5);

    // Board background
    this.add.rectangle(
      BOARD_OFFSET_X + (BOARD_COLS * TILE_SIZE) / 2,
      BOARD_OFFSET_Y + (BOARD_ROWS * TILE_SIZE) / 2,
      BOARD_COLS * TILE_SIZE + 4,
      BOARD_ROWS * TILE_SIZE + 4,
      0x111122,
    ).setStrokeStyle(1, 0x333355);

    // Initialize board
    this.board = new Board();
    this.board.init();
    this.boardRenderer = new BoardRenderer(this, this.board);
    this.boardRenderer.createSprites();

    // Chain timer + combo
    this.chainTimer = new ChainTimer();
    this.comboTracker = new ComboTracker();

    // UI
    this.timerBar = new TimerBar(this);
    this.comboDisplay = new ComboDisplay(this);

    // Touch input
    this.setupInput();

    // Exit button (temporary)
    const backBtn = this.add.text(20, 10, '< EXIT', {
      fontSize: '12px',
      color: '#aaaaaa',
      fontFamily: 'monospace',
    }).setInteractive({ useHandCursor: true });

    backBtn.on('pointerdown', () => {
      this.cleanUp();
      this.scene.start('BattleResultScene', { victory: true, levelId: this.levelId });
    });
  }

  update(_time: number, delta: number): void {
    if (this.phase !== 'PLAYER') return;

    if (this.chainTimer.state === 'running') {
      this.chainTimer.update(delta);
      this.timerBar.update(this.chainTimer.progress);
    }

    if (this.chainTimer.state === 'expired') {
      this.onChainTimerExpired();
    }
  }

  private setupInput(): void {
    // Interactive zone over the board
    const zone = this.add.zone(
      BOARD_OFFSET_X,
      BOARD_OFFSET_Y,
      BOARD_COLS * TILE_SIZE,
      BOARD_ROWS * TILE_SIZE,
    ).setOrigin(0, 0).setInteractive();

    zone.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.inputLocked || this.phase !== 'PLAYER') return;

      const tilePos = this.boardRenderer.screenToTile(pointer.x, pointer.y);
      if (!tilePos) return;

      const tile = this.board.getTile(tilePos.row, tilePos.col);
      if (!tile || tile.matched) return;

      this.swipeStart = { x: pointer.x, y: pointer.y };

      if (this.selectedTile) {
        // Second click — try to swap
        this.trySwap(this.selectedTile, tile);
      } else {
        // First click — select
        this.selectTile(tile);
      }
    });

    zone.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      if (this.inputLocked || this.phase !== 'PLAYER' || !this.swipeStart) return;

      const dx = pointer.x - this.swipeStart.x;
      const dy = pointer.y - this.swipeStart.y;
      const distance = Math.sqrt(dx * dx + dy * dy);

      // Swipe detection (minimum distance of half a tile)
      if (distance > TILE_SIZE / 2 && this.selectedTile) {
        const absDx = Math.abs(dx);
        const absDy = Math.abs(dy);

        let targetRow = this.selectedTile.row;
        let targetCol = this.selectedTile.col;

        if (absDx > absDy) {
          targetCol += dx > 0 ? 1 : -1;
        } else {
          targetRow += dy > 0 ? 1 : -1;
        }

        const targetTile = this.board.getTile(targetRow, targetCol);
        if (targetTile && !targetTile.matched) {
          this.trySwap(this.selectedTile, targetTile);
        }
      }

      this.swipeStart = null;
    });
  }

  private selectTile(tile: TileData): void {
    this.clearSelection();
    this.selectedTile = tile;

    const pos = this.boardRenderer.tileToScreen(tile.row, tile.col);
    this.selectedHighlight = this.add.rectangle(
      pos.x, pos.y,
      TILE_SIZE - 2, TILE_SIZE - 2,
    ).setStrokeStyle(2, 0xffffff).setFillStyle(0xffffff, 0.15);
  }

  private clearSelection(): void {
    this.selectedTile = null;
    if (this.selectedHighlight) {
      this.selectedHighlight.destroy();
      this.selectedHighlight = null;
    }
  }

  private async trySwap(tileA: TileData, tileB: TileData): Promise<void> {
    this.clearSelection();

    if (tileA === tileB) return;
    if (tileA.matched || tileB.matched) return;

    // Check adjacency
    const dr = Math.abs(tileA.row - tileB.row);
    const dc = Math.abs(tileA.col - tileB.col);
    if (!((dr === 1 && dc === 0) || (dr === 0 && dc === 1))) {
      // Not adjacent — just select the new tile
      this.selectTile(tileB);
      return;
    }

    this.inputLocked = true;

    // Perform swap in logic
    const swapped = this.board.swap(tileA, tileB);
    if (!swapped) {
      this.inputLocked = false;
      return;
    }

    // Animate swap
    await this.boardRenderer.animateSwap(tileA, tileB);

    // Detect matches
    const matches = this.board.findMatches();

    if (matches.length === 0) {
      // No match — swap back
      this.board.swap(tileA, tileB);
      await this.boardRenderer.animateSwap(tileA, tileB);
      this.inputLocked = false;
      return;
    }

    // Valid swap! Mark matches and accumulate
    this.board.markMatches(matches);
    this.pendingMatches.push(...matches);
    this.comboTracker.increment();

    // Highlight matched gems (visual feedback)
    await this.boardRenderer.animateMatches(matches);

    // Start chain timer on first match
    if (this.chainTimer.state === 'idle') {
      this.chainTimer.start();
    }

    this.comboDisplay.show(this.comboTracker.count, this.comboTracker.multiplier);
    this.inputLocked = false;
  }

  private async onChainTimerExpired(): Promise<void> {
    this.phase = 'RESOLVING';
    this.inputLocked = true;
    this.timerBar.hide();

    // Resolve all pending matches
    const allMatches = [...this.pendingMatches];
    this.pendingMatches = [];

    // Destroy matched gems + gravity + fill + chain
    const chainSteps = this.board.resolveChain();
    await this.boardRenderer.animateFullResolve(allMatches, chainSteps);

    // Count chain combos
    for (const step of chainSteps) {
      if (step.matches.length > 0) {
        this.comboTracker.increment();
        this.comboDisplay.show(this.comboTracker.count, this.comboTracker.multiplier);
      }
    }

    // Emit match results for battle system
    EventBus.emit('matchResolved', {
      matches: allMatches,
      chainSteps,
      comboMultiplier: this.comboTracker.multiplier,
      comboCount: this.comboTracker.count,
    });

    // Check for deadlock
    if (!this.board.hasValidMoves()) {
      this.board.shuffle();
      this.boardRenderer.createSprites();
    }

    // Reset for next turn
    this.chainTimer.reset();
    this.comboTracker.reset();
    this.phase = 'PLAYER';
    this.inputLocked = false;
  }

  private cleanUp(): void {
    EventBus.removeAll();
    this.boardRenderer?.destroy();
    this.timerBar?.destroy();
    this.comboDisplay?.destroy();
  }
}
