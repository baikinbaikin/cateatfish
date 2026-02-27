import { describe, it, expect } from 'vitest';
import { ComboTracker } from '../ComboTracker';

describe('ComboTracker', () => {
  it('should start at 0 count with 1.0x multiplier', () => {
    const tracker = new ComboTracker();
    expect(tracker.count).toBe(0);
    expect(tracker.multiplier).toBe(1.0);
  });

  it('should return 1.0x for first match (count=1)', () => {
    const tracker = new ComboTracker();
    tracker.increment();
    expect(tracker.count).toBe(1);
    expect(tracker.multiplier).toBe(1.0);
  });

  it('should return 1.25x for second match (count=2)', () => {
    const tracker = new ComboTracker();
    tracker.increment();
    tracker.increment();
    expect(tracker.count).toBe(2);
    expect(tracker.multiplier).toBeCloseTo(1.25);
  });

  it('should return 1.5x for third match (count=3)', () => {
    const tracker = new ComboTracker();
    tracker.increment();
    tracker.increment();
    tracker.increment();
    expect(tracker.multiplier).toBeCloseTo(1.5);
  });

  it('should follow formula: 1 + (count-1) * 0.25', () => {
    const tracker = new ComboTracker();
    for (let i = 0; i < 10; i++) {
      tracker.increment();
      const expected = 1 + (tracker.count - 1) * 0.25;
      expect(tracker.multiplier).toBeCloseTo(expected);
    }
  });

  it('should reset to 0', () => {
    const tracker = new ComboTracker();
    tracker.increment();
    tracker.increment();
    tracker.reset();
    expect(tracker.count).toBe(0);
    expect(tracker.multiplier).toBe(1.0);
  });
});
