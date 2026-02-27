import { BattleEnemy } from './BattleManager';

export function decrementCountdowns(enemies: BattleEnemy[]): void {
  for (const enemy of enemies) {
    if (enemy.hp > 0) {
      enemy.countdown--;
    }
  }
}

export function getAttackingEnemies(enemies: BattleEnemy[]): BattleEnemy[] {
  return enemies.filter((e) => e.hp > 0 && e.countdown <= 0);
}

export function resetCountdown(enemy: BattleEnemy): void {
  enemy.countdown = enemy.maxCountdown;
}
