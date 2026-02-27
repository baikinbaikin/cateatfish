import { CHAIN_TIMER_DURATION } from '../constants';

export type ChainTimerState = 'idle' | 'running' | 'paused' | 'expired';

export class ChainTimer {
  private _state: ChainTimerState = 'idle';
  private _elapsed: number = 0;
  private _duration: number;

  constructor(duration: number = CHAIN_TIMER_DURATION) {
    this._duration = duration;
  }

  get state(): ChainTimerState {
    return this._state;
  }

  get elapsed(): number {
    return this._elapsed;
  }

  get remaining(): number {
    return Math.max(0, this._duration - this._elapsed);
  }

  get progress(): number {
    return Math.min(1, this._elapsed / this._duration);
  }

  get duration(): number {
    return this._duration;
  }

  start(): void {
    if (this._state === 'idle') {
      this._state = 'running';
      this._elapsed = 0;
    }
  }

  update(deltaMs: number): void {
    if (this._state !== 'running') return;
    this._elapsed += deltaMs;
    if (this._elapsed >= this._duration) {
      this._elapsed = this._duration;
      this._state = 'expired';
    }
  }

  pause(): void {
    if (this._state === 'running') {
      this._state = 'paused';
    }
  }

  resume(): void {
    if (this._state === 'paused') {
      this._state = 'running';
    }
  }

  reset(): void {
    this._state = 'idle';
    this._elapsed = 0;
  }
}
