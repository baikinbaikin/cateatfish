import { describe, it, expect } from 'vitest';
import { ChainTimer } from '../ChainTimer';

describe('ChainTimer', () => {
  it('should start in idle state', () => {
    const timer = new ChainTimer(5000);
    expect(timer.state).toBe('idle');
    expect(timer.elapsed).toBe(0);
    expect(timer.remaining).toBe(5000);
    expect(timer.progress).toBe(0);
  });

  it('should transition to running on start', () => {
    const timer = new ChainTimer(5000);
    timer.start();
    expect(timer.state).toBe('running');
  });

  it('should not restart if already running', () => {
    const timer = new ChainTimer(5000);
    timer.start();
    timer.update(2000);
    timer.start(); // no-op
    expect(timer.elapsed).toBe(2000);
  });

  it('should track elapsed time', () => {
    const timer = new ChainTimer(5000);
    timer.start();
    timer.update(1000);
    expect(timer.elapsed).toBe(1000);
    expect(timer.remaining).toBe(4000);
    expect(timer.progress).toBeCloseTo(0.2);
  });

  it('should expire when time runs out', () => {
    const timer = new ChainTimer(5000);
    timer.start();
    timer.update(5000);
    expect(timer.state).toBe('expired');
    expect(timer.remaining).toBe(0);
    expect(timer.progress).toBe(1);
  });

  it('should not exceed duration', () => {
    const timer = new ChainTimer(5000);
    timer.start();
    timer.update(10000);
    expect(timer.elapsed).toBe(5000);
    expect(timer.state).toBe('expired');
  });

  it('should not update when idle', () => {
    const timer = new ChainTimer(5000);
    timer.update(1000);
    expect(timer.elapsed).toBe(0);
    expect(timer.state).toBe('idle');
  });

  it('should reset to idle', () => {
    const timer = new ChainTimer(5000);
    timer.start();
    timer.update(3000);
    timer.reset();
    expect(timer.state).toBe('idle');
    expect(timer.elapsed).toBe(0);
  });

  describe('pause/resume', () => {
    it('should transition running → paused and preserve elapsed', () => {
      const timer = new ChainTimer(5000);
      timer.start();
      timer.update(2000);
      timer.pause();
      expect(timer.state).toBe('paused');
      expect(timer.elapsed).toBe(2000);
    });

    it('should not accumulate time while paused', () => {
      const timer = new ChainTimer(5000);
      timer.start();
      timer.update(1000);
      timer.pause();
      timer.update(3000);
      expect(timer.elapsed).toBe(1000);
      expect(timer.state).toBe('paused');
    });

    it('should transition paused → running on resume', () => {
      const timer = new ChainTimer(5000);
      timer.start();
      timer.update(1000);
      timer.pause();
      timer.resume();
      expect(timer.state).toBe('running');
    });

    it('should continue timing after resume', () => {
      const timer = new ChainTimer(5000);
      timer.start();
      timer.update(1000);
      timer.pause();
      timer.resume();
      timer.update(1000);
      expect(timer.elapsed).toBe(2000);
      expect(timer.state).toBe('running');
    });

    it('should ignore pause() when idle', () => {
      const timer = new ChainTimer(5000);
      timer.pause();
      expect(timer.state).toBe('idle');
    });

    it('should ignore resume() when not paused', () => {
      const timer = new ChainTimer(5000);
      timer.start();
      timer.resume();
      expect(timer.state).toBe('running');
      expect(timer.elapsed).toBe(0);
    });

    it('should reset to idle from paused', () => {
      const timer = new ChainTimer(5000);
      timer.start();
      timer.update(2000);
      timer.pause();
      timer.reset();
      expect(timer.state).toBe('idle');
      expect(timer.elapsed).toBe(0);
    });

    it('should expire correctly after pause → resume cycle', () => {
      const timer = new ChainTimer(5000);
      timer.start();
      timer.update(2000);
      timer.pause();
      timer.resume();
      timer.update(3000);
      expect(timer.state).toBe('expired');
      expect(timer.elapsed).toBe(5000);
    });
  });
});
