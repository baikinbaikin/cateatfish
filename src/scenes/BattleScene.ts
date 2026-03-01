import Phaser from 'phaser';
import { GAME_WIDTH, BOARD_OFFSET_X, BOARD_OFFSET_Y, TILE_SIZE, BOARD_COLS, BOARD_ROWS, CRIT_RATE_BASE, CRIT_MULTIPLIER_DEFAULT, GEM_COLOR_HEX } from '../constants';
import { Board } from '../match3/Board';
import { TileData } from '../match3/Tile';
import { isAdjacent } from '../match3/SwapValidator';
import { MatchGroup, MatchType } from '../match3/MatchDetector';
import { ChainTimer } from '../match3/ChainTimer';
import { ComboTracker } from '../match3/ComboTracker';
import { BattleManager, BattleHero, MatchResolveData, AttackResult, EnemyAttackResult } from '../battle/BattleManager';
import { getLevelDef } from '../data/LevelDatabase';
import { HERO_DATABASE, HeroDef, getHeroDef } from '../data/HeroDatabase';
import { GameState } from '../data/GameState';
import { scaledAttack, scaledHp } from '../data/HeroInstance';
import { BoardRenderer } from '../rendering/BoardRenderer';
import { EnemyRenderer } from '../rendering/EnemyRenderer';
import { HeroBattleRenderer } from '../rendering/HeroBattleRenderer';
import { TimerBar } from '../ui/TimerBar';
import { ComboDisplay } from '../ui/ComboDisplay';
import { showDamageNumber } from '../ui/DamageNumber';
import { PauseOverlay } from '../ui/PauseOverlay';
import { TutorialOverlay } from '../ui/TutorialOverlay';
import { AudioManager } from '../audio/AudioManager';
import { saveGame } from '../data/SaveManager';
import { EventBus } from '../utils/EventBus';
import {
  screenShake,
  animateProjectile,
  animateAoEProjectiles,
  spawnHeroHitFlash,
  spawnHealParticles,
  animateHealRing,
  animateWaveTransition,
  animateEnrageShockwave,
} from '../rendering/BattleVFX';
import { findBestMove } from '../battle/AutoPlayBot';
import { injectTutorialBoard } from '../match3/TutorialBoardSetup';

type ScenePhase = 'PLAYER' | 'RESOLVING' | 'ENEMY' | 'RESULT';

export class BattleScene extends Phaser.Scene {
  private levelId: number = 1;
  private board!: Board;
  private boardRenderer!: BoardRenderer;
  private chainTimer!: ChainTimer;
  private comboTracker!: ComboTracker;
  private battleManager!: BattleManager;
  private enemyRenderer!: EnemyRenderer;
  private heroRenderer!: HeroBattleRenderer;
  private timerBar!: TimerBar;
  private comboDisplay!: ComboDisplay;
  private waveText!: Phaser.GameObjects.Text;
  private phase: ScenePhase = 'PLAYER';

  // Mode flags
  private diagonalMode: boolean = false;

  // Touch/input state
  private selectedTile: TileData | null = null;
  private selectedHighlight: Phaser.GameObjects.Rectangle | null = null;
  private swipeStart: { x: number; y: number } | null = null;
  private inputLocked: boolean = false;

  // Pause state (orthogonal to ScenePhase)
  isPaused: boolean = false;
  private pendingPause: boolean = false;
  private pauseOverlay!: PauseOverlay;
  private pauseBtn!: Phaser.GameObjects.Text;
  private visibilityHandler!: () => void;
  private blurHandler!: () => void;

  // Battle elapsed time tracking
  private battleElapsedMs: number = 0;

  // Auto-play state
  private autoPlay: boolean = false;
  private autoPlayAll: boolean = false;
  private autoMoveScheduled: boolean = false;
  private autoRoundCount: number = 0;

  // Board border state
  private boardBorder!: Phaser.GameObjects.Rectangle;
  private borderState: 'idle' | 'chaining' | 'locked' = 'locked';
  private borderPulseTween: Phaser.Tweens.Tween | null = null;

  // Accumulated matches during chain timer
  private pendingMatches: MatchGroup[] = [];

  // Timer warning SFX debounce
  private timerWarningPlayed: boolean = false;

  // Tutorial state
  private tutorialOverlay: TutorialOverlay | null = null;
  private tutorialStep: number | null = null;
  tutorialActive: boolean = false;

  constructor() {
    super({ key: 'BattleScene' });
  }

  init(data: { levelId?: number; autoPlay?: boolean; autoPlayAll?: boolean }): void {
    this.levelId = data.levelId ?? 1;
    this.autoPlay = data.autoPlay ?? false;
    this.autoPlayAll = data.autoPlayAll ?? false;
  }

  create(): void {
    this.phase = 'PLAYER';
    this.selectedTile = null;
    this.swipeStart = null;
    this.inputLocked = false;
    this.pendingMatches = [];
    this.diagonalMode = false;
    this.isPaused = false;
    this.pendingPause = false;
    this.battleElapsedMs = 0;
    this.timerWarningPlayed = false;
    this.autoMoveScheduled = false;
    this.autoRoundCount = 0;
    this.tutorialOverlay = null;
    this.tutorialStep = null;
    this.tutorialActive = false;

    const levelDef = getLevelDef(this.levelId);
    if (!levelDef) {
      this.scene.start('LevelSelectScene');
      return;
    }

    this.diagonalMode = levelDef.diagonalMode ?? false;

    // Title
    this.add.text(GAME_WIDTH / 2, 15, levelDef.name, {
      fontSize: '14px',
      color: '#ffffff',
      fontFamily: 'monospace',
    }).setOrigin(0.5);

    // Wave indicator
    this.waveText = this.add.text(GAME_WIDTH / 2, 32, '', {
      fontSize: '10px',
      color: '#aaaaaa',
      fontFamily: 'monospace',
    }).setOrigin(0.5);

    // Initialize battle — use selected party, fallback to first 3
    const selectedIds = GameState.selectedPartyIds;
    let heroDefs: HeroDef[] = selectedIds
      .map((id) => getHeroDef(id))
      .filter((d): d is HeroDef => d !== undefined);
    if (heroDefs.length === 0) heroDefs = HERO_DATABASE.slice(0, 3);

    const heroes: BattleHero[] = heroDefs.map((def) => {
      const inst = GameState.getHeroInstance(def.id);
      const hp = scaledHp(def.baseHp, inst.level);
      const atk = scaledAttack(def.baseAttack, inst.level);
      return {
        id: def.id,
        name: def.name,
        color: def.color,
        hp,
        maxHp: hp,
        attack: atk,
        critRate: def.critRate ?? CRIT_RATE_BASE,
        critMultiplier: def.critMultiplier ?? CRIT_MULTIPLIER_DEFAULT,
      };
    });

    this.battleManager = new BattleManager(levelDef, heroes, heroDefs);

    // Renderers
    this.enemyRenderer = new EnemyRenderer(this);
    this.heroRenderer = new HeroBattleRenderer(this);

    // Board background
    this.boardBorder = this.add.rectangle(
      BOARD_OFFSET_X + (BOARD_COLS * TILE_SIZE) / 2,
      BOARD_OFFSET_Y + (BOARD_ROWS * TILE_SIZE) / 2,
      BOARD_COLS * TILE_SIZE + 4,
      BOARD_ROWS * TILE_SIZE + 4,
      0x111122,
    ).setStrokeStyle(2, 0x333355);
    this.borderState = 'locked';

    // Board
    this.board = new Board();
    this.board.init();
    this.boardRenderer = new BoardRenderer(this, this.board);
    this.boardRenderer.createSprites();

    // Tutorial setup — inject board + overlay for first Level 1
    if (this.levelId === 1 && !GameState.tutorialCompleted && !this.autoPlay) {
      this.injectTutorialBoard();
      this.boardRenderer.createSprites();
      this.setupTutorial();
    }

    // Chain timer + combo
    this.chainTimer = new ChainTimer();
    this.comboTracker = new ComboTracker();

    // UI
    this.timerBar = new TimerBar(this);
    this.comboDisplay = new ComboDisplay(this);

    // Setup events
    this.setupBattleEvents();

    // Touch input
    this.setupInput();

    // Start battle + BGM
    this.battleManager.start();
    AudioManager.playBGM('battle');
    this.heroRenderer.createHeroes(this.battleManager.heroes);
    this.updateWaveText();

    // Show leader skill name
    const leaderDef = heroDefs[0];
    if (leaderDef?.leaderSkill) {
      const lsText = this.add.text(GAME_WIDTH / 2, BOARD_OFFSET_Y - 15, leaderDef.leaderSkill.name, {
        fontSize: '12px',
        color: '#ffdd44',
        fontFamily: 'monospace',
        fontStyle: 'bold',
        stroke: '#000000',
        strokeThickness: 2,
      }).setOrigin(0.5).setAlpha(1);

      this.tweens.add({
        targets: lsText,
        alpha: 0,
        delay: 1500,
        duration: 500,
        onComplete: () => lsText.destroy(),
      });
    }

    // Pause button (replaces old EXIT button)
    this.pauseBtn = this.add.text(20, 10, '⏸', {
      fontSize: '16px',
      color: '#aaaaaa',
      fontFamily: 'monospace',
    }).setInteractive({ useHandCursor: true });

    this.pauseBtn.on('pointerdown', () => {
      AudioManager.playSFX('button_click');
      this.requestPause();
    });

    // Pause overlay
    this.pauseOverlay = new PauseOverlay(this, {
      onResume: () => this.resumeGame(),
      onExit: () => {
        this.cleanUp();
        this.scene.start('LevelSelectScene');
      },
    });

    // Auto-play setup: speed up chain timer + show indicator
    if (this.autoPlay) {
      (this.chainTimer as any)._duration = 500;
      this.add.text(GAME_WIDTH - 10, 10, '🤖 自動試玩中', {
        fontSize: '10px',
        color: '#44ccff',
        fontFamily: 'monospace',
        fontStyle: 'bold',
      }).setOrigin(1, 0);
    }

    // Auto-pause on background / blur
    this.visibilityHandler = () => {
      if (document.hidden) this.requestPause();
    };
    this.blurHandler = () => {
      this.requestPause();
    };
    document.addEventListener('visibilitychange', this.visibilityHandler);
    this.game.events.on('blur', this.blurHandler);
  }

  update(_time: number, delta: number): void {
    if (this.isPaused) return;
    this.battleElapsedMs += delta;
    this.updateBoardBorder();
    if (this.phase !== 'PLAYER') return;

    if (this.chainTimer.state === 'running') {
      this.chainTimer.update(delta);
      this.timerBar.update(this.chainTimer.progress);

      // Timer warning SFX when ≤ 1 second remaining
      if (this.chainTimer.remaining <= 1000 && !this.timerWarningPlayed) {
        this.timerWarningPlayed = true;
        AudioManager.playSFX('timer_warning');
      }
    }

    if (this.chainTimer.state === 'expired') {
      this.onChainTimerExpired();
      return;
    }

    // Auto-play: schedule a bot move when idle
    if (this.autoPlay && this.chainTimer.state === 'idle' && !this.autoMoveScheduled) {
      this.autoMoveScheduled = true;
      this.time.delayedCall(400, () => {
        if (this.phase !== 'PLAYER') { this.autoMoveScheduled = false; return; }
        const aliveHeroColors = new Set(
          this.battleManager.aliveHeroes.map((h) => h.color),
        );
        const move = findBestMove(this.board, this.diagonalMode, aliveHeroColors);
        if (move) {
          const tileA = this.board.getTile(move.fromRow, move.fromCol);
          const tileB = this.board.getTile(move.toRow, move.toCol);
          if (tileA && tileB) {
            this.trySwap(tileA, tileB);
          }
        }
        this.autoMoveScheduled = false;
      });
    }
  }

  private updateBoardBorder(): void {
    // Determine target state
    let target: 'idle' | 'chaining' | 'locked';
    if (this.phase === 'PLAYER' && !this.inputLocked && this.chainTimer.state === 'idle') {
      target = 'idle';
    } else if (this.phase === 'PLAYER' && this.chainTimer.state === 'running') {
      target = 'chaining';
    } else {
      target = 'locked';
    }

    if (target !== this.borderState) {
      // Stop existing pulse tween on state change
      if (this.borderPulseTween) {
        this.borderPulseTween.stop();
        this.borderPulseTween = null;
        this.boardBorder.setAlpha(1);
      }
      this.borderState = target;

      if (target === 'idle') {
        this.boardBorder.setStrokeStyle(2, 0x2ecc71);
        this.borderPulseTween = this.tweens.add({
          targets: this.boardBorder,
          alpha: { from: 1.0, to: 0.6 },
          duration: 800,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      } else if (target === 'locked') {
        this.boardBorder.setStrokeStyle(2, 0x333355);
      }
    }

    // Chaining: update border color every frame to follow timer progress
    if (target === 'chaining') {
      const remaining = 1 - this.chainTimer.progress;
      let color: number;
      if (remaining > 0.5) {
        color = 0x2ecc71; // green
      } else if (remaining > 0.25) {
        color = 0xf1c40f; // yellow
      } else {
        color = 0xe74c3c; // red
      }
      this.boardBorder.setStrokeStyle(2, color);
    }
  }

  private setupBattleEvents(): void {
    EventBus.on('waveStart', async () => {
      this.enemyRenderer.createEnemies(this.battleManager.enemies);
      this.updateWaveText();

      // Wave transition effect (skip for first wave)
      if (this.battleManager.currentWave > 0) {
        await animateWaveTransition(this, this.battleManager.currentWave, this.battleManager.totalWaves);
      }
    });

    EventBus.on('bossEnrage', async (data: unknown) => {
      const { enemyId } = data as { enemyId: string };
      // "ENRAGED!" floating text
      const enrageText = this.add.text(GAME_WIDTH / 2, 170, '狂暴化喵！', {
        fontSize: '16px',
        color: '#ff0000',
        fontFamily: 'monospace',
        fontStyle: 'bold',
        stroke: '#000000',
        strokeThickness: 3,
      }).setOrigin(0.5);

      this.tweens.add({
        targets: enrageText,
        y: enrageText.y - 25,
        alpha: 0,
        duration: 1500,
        onComplete: () => enrageText.destroy(),
      });

      // Enrage shockwave + screen shake
      const enragePos = this.enemyRenderer.getEnemyPosition(enemyId);
      if (enragePos) {
        animateEnrageShockwave(this, enragePos.x, enragePos.y);
      }
      screenShake(this, 0.005, 200);
      await this.enemyRenderer.animateEnrage(enemyId);
    });
  }

  private updateWaveText(): void {
    this.waveText.setText(
      `第 ${this.battleManager.currentWave + 1}/${this.battleManager.totalWaves} 波`,
    );
  }

  private setupInput(): void {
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
        this.trySwap(this.selectedTile, tile);
      } else {
        this.selectTile(tile);
      }
    });

    zone.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      if (this.inputLocked || this.phase !== 'PLAYER' || !this.swipeStart) return;

      const dx = pointer.x - this.swipeStart.x;
      const dy = pointer.y - this.swipeStart.y;
      const distance = Math.sqrt(dx * dx + dy * dy);

      if (distance > TILE_SIZE / 2 && this.selectedTile) {
        let targetRow = this.selectedTile.row;
        let targetCol = this.selectedTile.col;

        if (this.diagonalMode) {
          // 8-direction: divide angle into 8 sectors of 45°
          const angle = Math.atan2(dy, dx); // -PI to PI
          const sector = Math.round(angle / (Math.PI / 4));
          // sector: -4=left, -3=up-left, -2=up, -1=up-right, 0=right, 1=down-right, 2=down, 3=down-left, 4=left
          switch (sector) {
            case 0:  targetCol += 1; break;                     // right
            case 1:  targetRow += 1; targetCol += 1; break;     // down-right
            case 2:  targetRow += 1; break;                     // down
            case 3:  targetRow += 1; targetCol -= 1; break;     // down-left
            case 4: case -4: targetCol -= 1; break;             // left
            case -3: targetRow -= 1; targetCol -= 1; break;     // up-left
            case -2: targetRow -= 1; break;                     // up
            case -1: targetRow -= 1; targetCol += 1; break;     // up-right
          }
        } else {
          // 4-direction: original logic
          const absDx = Math.abs(dx);
          const absDy = Math.abs(dy);
          if (absDx > absDy) {
            targetCol += dx > 0 ? 1 : -1;
          } else {
            targetRow += dy > 0 ? 1 : -1;
          }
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

    if (!isAdjacent(tileA, tileB, this.diagonalMode)) {
      this.selectTile(tileB);
      return;
    }

    // Tutorial: restrict to allowed swap only
    if (this.tutorialActive && this.tutorialStep !== 2) {
      const allowed = this.getTutorialAllowedSwap();
      if (allowed) {
        const matchForward = tileA.row === allowed.r1 && tileA.col === allowed.c1
          && tileB.row === allowed.r2 && tileB.col === allowed.c2;
        const matchReverse = tileA.row === allowed.r2 && tileA.col === allowed.c2
          && tileB.row === allowed.r1 && tileB.col === allowed.c1;
        if (!matchForward && !matchReverse) {
          this.selectTile(tileB);
          return;
        }
      }
    }

    this.inputLocked = true;

    const swapped = this.board.swap(tileA, tileB, this.diagonalMode);
    if (!swapped) {
      this.inputLocked = false;
      return;
    }

    await this.boardRenderer.animateSwap(tileA, tileB);
    AudioManager.playSFX('tile_swap');

    // During chain timer: detect matches INCLUDING already-matched tiles
    // so L/T shapes across matched/unmatched boundaries are found
    const isChaining = this.chainTimer.state === 'running';
    const allGroups = this.board.findMatches({ includeMatched: isChaining });

    // Filter: only groups that contain at least one NEW (unmatched) tile
    const relevantGroups = allGroups.filter((g) =>
      g.tiles.some((t) => !t.matched),
    );

    if (relevantGroups.length === 0) {
      // No new match, no extension → swap back
      this.board.swap(tileA, tileB, this.diagonalMode);
      await this.boardRenderer.animateSwap(tileA, tileB);
      this.inputLocked = false;
      return;
    }

    // Collect only NEW tiles from relevant groups (don't re-count already matched)
    const newTiles: TileData[] = [];
    for (const group of relevantGroups) {
      const groupNewTiles = group.tiles.filter((t) => !t.matched);
      for (const t of groupNewTiles) {
        t.matched = true;
        newTiles.push(t);
      }
      // Add only new tiles to pending (old tiles are already counted)
      if (groupNewTiles.length > 0) {
        this.pendingMatches.push({
          tiles: groupNewTiles,
          color: group.color,
          type: group.type,
        });
      }
    }

    // Apply persistent matched visual to newly matched tiles
    for (const t of newTiles) {
      this.boardRenderer.applyMatchedVisual(t);
    }

    AudioManager.playSFX('tile_match');
    this.comboTracker.increment();
    AudioManager.playSFX('combo_hit', { comboCount: this.comboTracker.count });

    // Highlight the newly matched tiles
    if (newTiles.length > 0) {
      await this.boardRenderer.animateMatches([{
        tiles: newTiles,
        color: newTiles[0].color,
        type: MatchType.THREE,
      }]);
    }

    if (this.chainTimer.state === 'idle') {
      // Tutorial: don't start timer in steps 1 & 2
      if (!(this.tutorialActive && (this.tutorialStep === 1 || this.tutorialStep === 2))) {
        this.chainTimer.start();
      }
    }

    this.comboDisplay.show(this.comboTracker.count, this.comboTracker.multiplier);

    // Tutorial: advance steps after successful match
    if (this.tutorialActive) {
      if (this.tutorialStep === 1) {
        this.inputLocked = true;
        this.tutorialStep = 2;
        this.time.delayedCall(800, () => this.tutorialOverlay?.show(2));
        return;
      }
      if (this.tutorialStep === 3) {
        this.time.delayedCall(500, () => this.endTutorial(false));
      }
    }

    this.inputLocked = false;
  }

  private requestPause(): void {
    if (this.isPaused) return;
    if (this.phase === 'RESULT') return;

    if (this.phase === 'RESOLVING' || this.phase === 'ENEMY') {
      this.pendingPause = true;
      return;
    }

    this.enterPause();
  }

  private enterPause(): void {
    this.isPaused = true;
    this.pendingPause = false;
    this.inputLocked = true;
    this.chainTimer.pause();
    AudioManager.pauseBGM();
    this.pauseOverlay.show();
  }

  private resumeGame(): void {
    this.isPaused = false;
    this.pauseOverlay.hide();
    this.chainTimer.resume();
    AudioManager.resumeBGM();

    if (this.phase === 'PLAYER') {
      this.inputLocked = false;
    }
  }

  private async onChainTimerExpired(): Promise<void> {
    this.phase = 'RESOLVING';
    this.inputLocked = true;
    this.timerBar.hide();
    this.clearSelection();

    const allMatches = [...this.pendingMatches];
    this.pendingMatches = [];

    // Resolve chain (pass initial matches for bomb spawning)
    const chainSteps = this.board.resolveChain(undefined, allMatches);
    await this.boardRenderer.animateFullResolve(allMatches, chainSteps);

    for (const step of chainSteps) {
      if (step.matches.length > 0) {
        this.comboTracker.increment();
        this.comboDisplay.show(this.comboTracker.count, this.comboTracker.multiplier);
      }
    }

    // Hero attacks
    const resolveData: MatchResolveData = {
      matches: allMatches,
      chainSteps,
      comboMultiplier: this.comboTracker.multiplier,
      comboCount: this.comboTracker.count,
    };

    const resolveResult = this.battleManager.resolveMatches(resolveData);
    await this.animateHeroAttacks(resolveResult.attacks);

    // Heal visual
    if (resolveResult.heal) {
      await this.animateHeal(resolveResult.heal.amount);
    }

    // Check wave status
    const waveStatus = this.battleManager.checkWaveStatus();
    if (waveStatus === 'win') {
      this.phase = 'RESULT';
      await this.delay(500);
      const allAlive = this.battleManager.heroes.every((h) => h.hp > 0);
      this.cleanUp();
      this.scene.start('BattleResultScene', {
        victory: true,
        levelId: this.levelId,
        elapsedMs: this.battleElapsedMs,
        allAlive,
        autoPlay: this.autoPlay,
        autoPlayAll: this.autoPlayAll,
      });
      return;
    }

    // Enemy turn
    this.phase = 'ENEMY';
    const enemyResults = this.battleManager.processEnemyTurn();
    this.enemyRenderer.updateAll(this.battleManager.enemies);
    await this.animateEnemyAttacks(enemyResults);

    // Check party status
    const partyStatus = this.battleManager.checkPartyStatus();
    if (partyStatus === 'lose') {
      this.phase = 'RESULT';
      await this.delay(500);
      this.cleanUp();
      this.scene.start('BattleResultScene', {
        victory: false,
        levelId: this.levelId,
        autoPlay: this.autoPlay,
        autoPlayAll: this.autoPlayAll,
      });
      return;
    }

    // Check for deadlock
    if (!this.board.hasValidMoves(this.diagonalMode)) {
      this.board.shuffle();
      this.boardRenderer.createSprites();
    }

    // Next player turn
    this.chainTimer.reset();
    this.comboTracker.reset();
    this.timerWarningPlayed = false;
    this.phase = 'PLAYER';

    // Auto-play safety net
    if (this.autoPlay) {
      this.autoRoundCount++;
      // After 15 rounds, weaken enemies to ensure progress
      if (this.autoRoundCount >= 15) {
        for (const enemy of this.battleManager.enemies) {
          if (enemy.hp > 1) enemy.hp = 1;
        }
        this.enemyRenderer.updateAll(this.battleManager.enemies);
      }
      // Every 10 rounds, heal heroes to full
      if (this.autoRoundCount % 10 === 0) {
        for (const hero of this.battleManager.heroes) {
          if (hero.hp > 0) hero.hp = hero.maxHp;
        }
        this.heroRenderer.updateAll(this.battleManager.heroes);
      }
    }

    if (this.pendingPause) {
      this.enterPause();
      return;
    }

    this.inputLocked = false;
  }

  private async animateHeroAttacks(results: AttackResult[]): Promise<void> {
    // Group AoE attacks by hero to animate them simultaneously
    const processed = new Set<string>();
    let i = 0;

    while (i < results.length) {
      const result = results[i];

      // Look up hero color for projectile
      const hero = this.battleManager.heroes.find((h) => h.id === result.heroId);
      const heroColor = hero ? GEM_COLOR_HEX[hero.color] : 0xffffff;
      const heroPos = this.heroRenderer.getHeroPosition(result.heroId);

      // Check if this is an AoE attack (multiple results for same hero)
      if (result.isAoE && !processed.has(result.heroId)) {
        processed.add(result.heroId);
        const aoeBatch = results.filter((r) => r.heroId === result.heroId);

        AudioManager.playSFX('hero_attack');
        await this.heroRenderer.animateAttack(result.heroId);

        // AoE projectiles
        if (heroPos) {
          const targets = aoeBatch
            .map((r) => this.enemyRenderer.getEnemyPosition(r.targetId))
            .filter((p): p is { x: number; y: number } => p !== null);
          await animateAoEProjectiles(this, heroPos.x, heroPos.y, targets, heroColor);
        }

        // Screen shake for AoE
        screenShake(this, 0.006, 150);

        // Show "AOE!" text
        const aoeLabel = this.add.text(GAME_WIDTH / 2, 190, '範圍攻擊！', {
          fontSize: '14px',
          color: '#ff8800',
          fontFamily: 'monospace',
          fontStyle: 'bold',
          stroke: '#000000',
          strokeThickness: 3,
        }).setOrigin(0.5);

        this.tweens.add({
          targets: aoeLabel,
          y: aoeLabel.y - 20,
          alpha: 0,
          duration: 1000,
          onComplete: () => aoeLabel.destroy(),
        });

        // Hit all enemies simultaneously
        const hitPromises: Promise<void>[] = [];
        for (const aoeResult of aoeBatch) {
          hitPromises.push(this.enemyRenderer.animateHit(aoeResult.targetId));

          const enemyPos = this.enemyRenderer.getEnemyPosition(aoeResult.targetId);
          if (enemyPos) {
            let color = '#ffffff';
            if (aoeResult.isCrit) color = '#ffcc00';
            if (aoeResult.isAdvantage) color = '#ff6600';
            if (aoeResult.isDisadvantage) color = '#6699ff';

            showDamageNumber(this, enemyPos.x, enemyPos.y, aoeResult.damage, {
              color,
              isAdvantage: aoeResult.isAdvantage,
              isCrit: aoeResult.isCrit,
            });
          }
        }
        await Promise.all(hitPromises);

        // Handle kills
        for (const aoeResult of aoeBatch) {
          if (aoeResult.targetKilled) {
            AudioManager.playSFX('enemy_defeat');
            screenShake(this, 0.003, 60);
            await this.enemyRenderer.animateDeath(aoeResult.targetId);
          }
        }

        this.enemyRenderer.updateAll(this.battleManager.enemies);
        await this.delay(300);

        // Skip remaining results for this hero (already processed)
        i += aoeBatch.length;
        continue;
      }

      // Non-AoE: single target attack (original logic)
      if (!processed.has(result.heroId + result.targetId)) {
        AudioManager.playSFX('hero_attack');
        await this.heroRenderer.animateAttack(result.heroId);

        // Projectile
        const enemyPos = this.enemyRenderer.getEnemyPosition(result.targetId);
        if (heroPos && enemyPos) {
          await animateProjectile(this, heroPos.x, heroPos.y, enemyPos.x, enemyPos.y, heroColor, {
            isCrit: result.isCrit,
          });
        }

        // Screen shake
        screenShake(this, result.isCrit ? 0.005 : 0.002, result.isCrit ? 120 : 80);

        await this.enemyRenderer.animateHit(result.targetId);

        if (enemyPos) {
          let color = '#ffffff';
          if (result.isCrit) color = '#ffcc00';
          if (result.isAdvantage) color = '#ff6600';
          if (result.isDisadvantage) color = '#6699ff';

          showDamageNumber(this, enemyPos.x, enemyPos.y, result.damage, {
            color,
            isAdvantage: result.isAdvantage,
            isCrit: result.isCrit,
          });

          // "CRITICAL!" text
          if (result.isCrit) {
            const critText = this.add.text(enemyPos.x, enemyPos.y - 30, '暴擊！', {
              fontSize: '10px',
              color: '#ffcc00',
              fontFamily: 'monospace',
              fontStyle: 'bold',
              stroke: '#000000',
              strokeThickness: 2,
            }).setOrigin(0.5);

            this.tweens.add({
              targets: critText,
              y: critText.y - 20,
              alpha: 0,
              duration: 1000,
              onComplete: () => critText.destroy(),
            });
          }

          // "SUPER EFFECTIVE!" text
          if (result.isAdvantage) {
            const seText = this.add.text(enemyPos.x, enemyPos.y - 20, '屬性克制！', {
              fontSize: '10px',
              color: '#ff8800',
              fontFamily: 'monospace',
              fontStyle: 'bold',
              stroke: '#000000',
              strokeThickness: 2,
            }).setOrigin(0.5);

            this.tweens.add({
              targets: seText,
              y: seText.y - 20,
              alpha: 0,
              duration: 1000,
              onComplete: () => seText.destroy(),
            });
          }
        }

        if (result.targetKilled) {
          AudioManager.playSFX('enemy_defeat');
          screenShake(this, 0.003, 60);
          await this.enemyRenderer.animateDeath(result.targetId);
        }

        this.enemyRenderer.updateAll(this.battleManager.enemies);
        await this.delay(200);
      }

      i++;
    }
  }

  private async animateHeal(amount: number): Promise<void> {
    // "HEAL!" floating text (pink, matching HEART gem color)
    const healLabel = this.add.text(GAME_WIDTH / 2, 220, '治療！', {
      fontSize: '14px',
      color: '#ff69b4',
      fontFamily: 'monospace',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 3,
    }).setOrigin(0.5);

    this.tweens.add({
      targets: healLabel,
      y: healLabel.y - 25,
      alpha: 0,
      duration: 1000,
      onComplete: () => healLabel.destroy(),
    });

    // Per-hero: green tint flash + heal particles + green +amount number
    const healPromises: Promise<void>[] = [];
    for (const hero of this.battleManager.aliveHeroes) {
      healPromises.push(this.heroRenderer.animateHeal(hero.id));

      const pos = this.heroRenderer.getHeroPosition(hero.id);
      if (pos) {
        showDamageNumber(this, pos.x, pos.y - 10, amount, { isHeal: true });
        spawnHealParticles(this, pos.x, pos.y);
        animateHealRing(this, pos.x, pos.y);
      }
    }

    await Promise.all(healPromises);

    // Update HP bars
    this.heroRenderer.updateAll(this.battleManager.heroes);
    await this.delay(200);
  }

  private async animateEnemyAttacks(results: EnemyAttackResult[]): Promise<void> {
    for (const result of results) {
      AudioManager.playSFX('enemy_hit');

      // Check if this is a boss attack for stronger shake
      const enemy = this.battleManager.enemies.find((e) => e.id === result.enemyId);
      const isBoss = enemy?.isBoss ?? false;

      await this.heroRenderer.animateHit(result.targetId);

      // Red hit flash on hero
      const heroPos = this.heroRenderer.getHeroPosition(result.targetId);
      if (heroPos) {
        spawnHeroHitFlash(this, heroPos.x, heroPos.y);
        showDamageNumber(this, heroPos.x, heroPos.y, result.damage, {
          color: '#ff4444',
        });
      } else {
        showDamageNumber(this, GAME_WIDTH / 2, 250, result.damage, {
          color: '#ff4444',
        });
      }

      // Screen shake
      screenShake(this, isBoss ? 0.008 : 0.003, isBoss ? 200 : 100);

      this.heroRenderer.updateAll(this.battleManager.heroes);
      await this.delay(300);
    }
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => {
      this.time.delayedCall(ms, resolve);
    });
  }

  private cleanUp(): void {
    AudioManager.stopBGM();
    document.removeEventListener('visibilitychange', this.visibilityHandler);
    this.game.events.off('blur', this.blurHandler);
    EventBus.removeAll();
    this.boardRenderer?.destroy();
    this.enemyRenderer?.destroy();
    this.heroRenderer?.destroy();
    this.timerBar?.destroy();
    this.comboDisplay?.destroy();
    this.pauseOverlay?.destroy();
    this.tutorialOverlay?.destroy();
  }

  /** Delegates to shared tutorial board setup utility. */
  private injectTutorialBoard(): void {
    injectTutorialBoard(this.board);
  }

  private setupTutorial(): void {
    this.tutorialActive = true;
    this.tutorialStep = 1;
    this.inputLocked = true;

    this.tutorialOverlay = new TutorialOverlay(this, this.boardRenderer, {
      onComplete: () => this.endTutorial(false),
      onSkip: () => this.endTutorial(true),
      onStepAdvance: (_from: number, to: number) => {
        this.tutorialStep = to;
        this.tutorialOverlay?.show(to as 1 | 2 | 3);
        if (to !== 2) {
          this.inputLocked = false;
        }
      },
    });

    this.time.delayedCall(500, () => {
      this.tutorialOverlay?.show(1);
      this.inputLocked = false;
    });
  }

  private endTutorial(skipped: boolean): void {
    if (!this.tutorialActive) return;
    this.tutorialActive = false;
    this.tutorialStep = null;
    this.tutorialOverlay?.hide();
    this.tutorialOverlay?.destroy();
    this.tutorialOverlay = null;
    GameState.tutorialCompleted = true;
    saveGame();
    this.inputLocked = false;

    if (skipped) {
      // Reset chain state so player starts fresh
      this.chainTimer.reset();
      this.comboTracker.reset();
      this.pendingMatches = [];
    }
  }

  private getTutorialAllowedSwap(): { r1: number; c1: number; r2: number; c2: number } | null {
    if (this.tutorialStep === 1) return { r1: 2, c1: 3, r2: 3, c2: 3 };
    if (this.tutorialStep === 3) return { r1: 5, c1: 3, r2: 5, c2: 4 };
    return null;
  }
}
