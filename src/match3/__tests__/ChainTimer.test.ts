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
});
