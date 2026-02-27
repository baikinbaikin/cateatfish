import { GemColor, ELEMENT_ADVANTAGE, ELEMENT_DISADVANTAGE, ELEMENT_NEUTRAL } from '../constants';

// Red > Green > Blue > Red (circular)
// Yellow ↔ Purple (mutual advantage)
// Heart = neutral to all

const advantageMap: Partial<Record<GemColor, GemColor>> = {
  [GemColor.RED]: GemColor.GREEN,
  [GemColor.GREEN]: GemColor.BLUE,
  [GemColor.BLUE]: GemColor.RED,
  [GemColor.YELLOW]: GemColor.PURPLE,
  [GemColor.PURPLE]: GemColor.YELLOW,
};

export function getElementMultiplier(attackColor: GemColor, defenseColor: GemColor): number {
  if (attackColor === GemColor.HEART || defenseColor === GemColor.HEART) {
    return ELEMENT_NEUTRAL;
  }

  if (advantageMap[attackColor] === defenseColor) {
    return ELEMENT_ADVANTAGE;
  }

  if (advantageMap[defenseColor] === attackColor) {
    return ELEMENT_DISADVANTAGE;
  }

  return ELEMENT_NEUTRAL;
}

export function isAdvantage(attackColor: GemColor, defenseColor: GemColor): boolean {
  return getElementMultiplier(attackColor, defenseColor) > ELEMENT_NEUTRAL;
}

export function isDisadvantage(attackColor: GemColor, defenseColor: GemColor): boolean {
  return getElementMultiplier(attackColor, defenseColor) < ELEMENT_NEUTRAL;
}
