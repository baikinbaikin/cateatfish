/**
 * Calculate star rating based on battle performance.
 * 1★ = cleared the level
 * 2★ = cleared within time limit
 * 3★ = cleared within time limit AND all heroes alive
 */
export function calculateStars(elapsedMs: number, timeLimitSec: number, allAlive: boolean): number {
  const withinTime = elapsedMs <= timeLimitSec * 1000;
  if (withinTime && allAlive) return 3;
  if (withinTime) return 2;
  return 1;
}
