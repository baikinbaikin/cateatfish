/**
 * AudioManager — Global singleton managing BGM and SFX playback.
 * Zero Phaser dependency. Uses Web Audio API only.
 */
import { GameState } from '../data/GameState';
import { saveGame } from '../data/SaveManager';
import { DEFAULT_MUSIC_VOLUME, DEFAULT_SFX_VOLUME } from '../constants';
import { scheduleMelody, melodyDuration, sfxTileSwap, sfxTileMatch, sfxComboHit, sfxHeroAttack, sfxEnemyHit, sfxEnemyDefeat, sfxButtonClick, sfxTimerWarning } from './SynthEngine';
import { BgmTrack, BGM_DEFS } from './MelodyData';

export type SfxName = 'tile_swap' | 'tile_match' | 'combo_hit' | 'hero_attack'
  | 'enemy_hit' | 'enemy_defeat' | 'button_click' | 'timer_warning';

class AudioManagerImpl {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;

  private _musicVolume: number = DEFAULT_MUSIC_VOLUME;
  private _sfxVolume: number = DEFAULT_SFX_VOLUME;
  private _lastMusicVolume: number = DEFAULT_MUSIC_VOLUME;
  private _lastSfxVolume: number = DEFAULT_SFX_VOLUME;

  private currentBgm: BgmTrack | null = null;
  private bgmTimer: ReturnType<typeof setTimeout> | null = null;
  private bgmOscillators: OscillatorNode[] = [];
  private bgmPlaying: boolean = false;

  /** Initialize AudioContext and read volumes from GameState */
  init(): void {
    try {
      this.ctx = new AudioContext();

      this.musicGain = this.ctx.createGain();
      this.musicGain.connect(this.ctx.destination);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.connect(this.ctx.destination);

      // Load volumes from GameState
      this._musicVolume = GameState.musicVolume;
      this._sfxVolume = GameState.sfxVolume;
      this._lastMusicVolume = this._musicVolume > 0 ? this._musicVolume : DEFAULT_MUSIC_VOLUME;
      this._lastSfxVolume = this._sfxVolume > 0 ? this._sfxVolume : DEFAULT_SFX_VOLUME;

      this.applyVolumes();
    } catch {
      // AudioContext not available — run silent
      this.ctx = null;
    }
  }

  /** Resume AudioContext (call from first user gesture on iOS) */
  unlock(): void {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  get available(): boolean {
    return this.ctx !== null;
  }

  // ---- Music volume ----

  get musicVolume(): number {
    return this._musicVolume;
  }

  set musicVolume(v: number) {
    this._musicVolume = Math.max(0, Math.min(1, v));
    if (this._musicVolume > 0) this._lastMusicVolume = this._musicVolume;
    this.applyVolumes();
    GameState.musicVolume = this._musicVolume;
    saveGame();
  }

  get isMusicMuted(): boolean {
    return this._musicVolume === 0;
  }

  toggleMusic(): void {
    if (this._musicVolume > 0) {
      this._lastMusicVolume = this._musicVolume;
      this.musicVolume = 0;
    } else {
      this.musicVolume = this._lastMusicVolume || DEFAULT_MUSIC_VOLUME;
    }
  }

  // ---- SFX volume ----

  get sfxVolume(): number {
    return this._sfxVolume;
  }

  set sfxVolume(v: number) {
    this._sfxVolume = Math.max(0, Math.min(1, v));
    if (this._sfxVolume > 0) this._lastSfxVolume = this._sfxVolume;
    this.applyVolumes();
    GameState.sfxVolume = this._sfxVolume;
    saveGame();
  }

  get isSfxMuted(): boolean {
    return this._sfxVolume === 0;
  }

  toggleSfx(): void {
    if (this._sfxVolume > 0) {
      this._lastSfxVolume = this._sfxVolume;
      this.sfxVolume = 0;
    } else {
      this.sfxVolume = this._lastSfxVolume || DEFAULT_SFX_VOLUME;
    }
  }

  // ---- BGM ----

  playBGM(track: BgmTrack): void {
    if (!this.ctx || !this.musicGain) return;

    // Same track already playing — do nothing
    if (this.currentBgm === track && this.bgmPlaying) return;

    this.stopBGMInternal();
    this.currentBgm = track;
    this.bgmPlaying = true;
    this.scheduleBgmLoop();
  }

  stopBGM(): void {
    this.stopBGMInternal();
    this.currentBgm = null;
  }

  pauseBGM(): void {
    this.bgmPlaying = false;
    this.stopBGMInternal(true); // keep currentBgm
  }

  resumeBGM(): void {
    if (this.currentBgm && !this.bgmPlaying) {
      this.bgmPlaying = true;
      this.scheduleBgmLoop();
    }
  }

  private stopBGMInternal(keepTrack: boolean = false): void {
    if (this.bgmTimer !== null) {
      clearTimeout(this.bgmTimer);
      this.bgmTimer = null;
    }

    // Stop all active oscillators
    for (const osc of this.bgmOscillators) {
      try { osc.stop(); } catch { /* already stopped */ }
    }
    this.bgmOscillators = [];
    this.bgmPlaying = false;

    if (!keepTrack) {
      this.currentBgm = null;
    }
  }

  private scheduleBgmLoop(): void {
    if (!this.ctx || !this.musicGain || !this.currentBgm || !this.bgmPlaying) return;

    const def = BGM_DEFS[this.currentBgm];
    const startTime = this.ctx.currentTime + 0.05; // small buffer

    // Schedule melody
    const melodyOscs = scheduleMelody(
      this.ctx, this.musicGain, def.melody, startTime, def.melodyGain,
    );

    // Schedule bass
    const bassOscs = def.bass.length > 0
      ? scheduleMelody(this.ctx, this.musicGain, def.bass, startTime, def.bassGain)
      : [];

    this.bgmOscillators = [...melodyOscs, ...bassOscs];

    const dur = Math.max(
      melodyDuration(def.melody),
      def.bass.length > 0 ? melodyDuration(def.bass) : 0,
    );

    if (def.loop) {
      // Schedule next loop just before current one ends
      const loopMs = dur * 1000 - 50; // slight overlap
      this.bgmTimer = setTimeout(() => {
        if (this.bgmPlaying) {
          this.bgmOscillators = [];
          this.scheduleBgmLoop();
        }
      }, Math.max(loopMs, 100));
    } else {
      // One-shot: clean up after done
      this.bgmTimer = setTimeout(() => {
        this.bgmOscillators = [];
        this.bgmPlaying = false;
        this.bgmTimer = null;
      }, dur * 1000 + 100);
    }
  }

  // ---- SFX ----

  playSFX(name: SfxName, opts?: { comboCount?: number }): void {
    if (!this.ctx || !this.sfxGain || this._sfxVolume === 0) return;

    const sfxMap: Record<SfxName, () => void> = {
      tile_swap: () => sfxTileSwap(this.ctx!, this.sfxGain!),
      tile_match: () => sfxTileMatch(this.ctx!, this.sfxGain!),
      combo_hit: () => sfxComboHit(this.ctx!, this.sfxGain!, opts?.comboCount ?? 1),
      hero_attack: () => sfxHeroAttack(this.ctx!, this.sfxGain!),
      enemy_hit: () => sfxEnemyHit(this.ctx!, this.sfxGain!),
      enemy_defeat: () => sfxEnemyDefeat(this.ctx!, this.sfxGain!),
      button_click: () => sfxButtonClick(this.ctx!, this.sfxGain!),
      timer_warning: () => sfxTimerWarning(this.ctx!, this.sfxGain!),
    };

    const fn = sfxMap[name];
    if (fn) fn();
  }

  // ---- Internal ----

  private applyVolumes(): void {
    if (this.musicGain) {
      this.musicGain.gain.value = this._musicVolume;
    }
    if (this.sfxGain) {
      this.sfxGain.gain.value = this._sfxVolume;
    }
  }

  destroy(): void {
    this.stopBGMInternal();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.musicGain = null;
    this.sfxGain = null;
    this.currentBgm = null;
  }
}

export const AudioManager = new AudioManagerImpl();
