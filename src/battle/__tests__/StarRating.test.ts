import { describe, it, expect } from 'vitest';
import { calculateStars } from '../StarRating';

describe('calculateStars', () => {
  // 1. 超時 + 有人陣亡 → 1★
  it('returns 1 star when over time and heroes dead', () => {
    expect(calculateStars(61000, 60, false)).toBe(1);
  });

  // 2. 未超時 + 有人陣亡 → 2★
  it('returns 2 stars when within time but heroes dead', () => {
    expect(calculateStars(30000, 60, false)).toBe(2);
  });

  // 3. 未超時 + 全員存活 → 3★
  it('returns 3 stars when within time and all alive', () => {
    expect(calculateStars(30000, 60, true)).toBe(3);
  });

  // 4. 剛好等於時間門檻 → 2★（邊界）
  it('returns 2 stars when exactly at time limit (not all alive)', () => {
    expect(calculateStars(60000, 60, false)).toBe(2);
  });

  // 5. 超過門檻 1ms → 1★
  it('returns 1 star when 1ms over time limit', () => {
    expect(calculateStars(60001, 60, false)).toBe(1);
  });

  // 6. 全員存活但超時 → 1★（不跳級）
  it('returns 1 star when all alive but over time (no skip)', () => {
    expect(calculateStars(90000, 60, true)).toBe(1);
  });

  // 7. 時間 0ms + 全員存活 → 3★
  it('returns 3 stars with 0ms elapsed and all alive', () => {
    expect(calculateStars(0, 60, true)).toBe(3);
  });

  // 8. timeLimitSec = 0 → 邊界測試
  it('handles timeLimitSec = 0 boundary', () => {
    // 0ms elapsed, 0s limit, all alive → within time (0 <= 0) → 3★
    expect(calculateStars(0, 0, true)).toBe(3);
    // 1ms elapsed, 0s limit → over time → 1★
    expect(calculateStars(1, 0, true)).toBe(1);
  });
});
