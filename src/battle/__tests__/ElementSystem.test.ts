import { describe, it, expect } from 'vitest';
import { getElementMultiplier, isAdvantage, isDisadvantage } from '../ElementSystem';
import { GemColor, ELEMENT_ADVANTAGE, ELEMENT_DISADVANTAGE, ELEMENT_NEUTRAL } from '../../constants';

describe('ElementSystem', () => {
  it('Red > Green', () => {
    expect(getElementMultiplier(GemColor.RED, GemColor.GREEN)).toBe(ELEMENT_ADVANTAGE);
    expect(isAdvantage(GemColor.RED, GemColor.GREEN)).toBe(true);
  });

  it('Green > Blue', () => {
    expect(getElementMultiplier(GemColor.GREEN, GemColor.BLUE)).toBe(ELEMENT_ADVANTAGE);
  });

  it('Blue > Red', () => {
    expect(getElementMultiplier(GemColor.BLUE, GemColor.RED)).toBe(ELEMENT_ADVANTAGE);
  });

  it('Green < Red (disadvantage)', () => {
    expect(getElementMultiplier(GemColor.GREEN, GemColor.RED)).toBe(ELEMENT_DISADVANTAGE);
    expect(isDisadvantage(GemColor.GREEN, GemColor.RED)).toBe(true);
  });

  it('Yellow ↔ Purple (mutual advantage)', () => {
    expect(getElementMultiplier(GemColor.YELLOW, GemColor.PURPLE)).toBe(ELEMENT_ADVANTAGE);
    expect(getElementMultiplier(GemColor.PURPLE, GemColor.YELLOW)).toBe(ELEMENT_ADVANTAGE);
  });

  it('Same element = neutral', () => {
    expect(getElementMultiplier(GemColor.RED, GemColor.RED)).toBe(ELEMENT_NEUTRAL);
    expect(getElementMultiplier(GemColor.BLUE, GemColor.BLUE)).toBe(ELEMENT_NEUTRAL);
  });

  it('Heart = always neutral', () => {
    expect(getElementMultiplier(GemColor.HEART, GemColor.RED)).toBe(ELEMENT_NEUTRAL);
    expect(getElementMultiplier(GemColor.RED, GemColor.HEART)).toBe(ELEMENT_NEUTRAL);
    expect(getElementMultiplier(GemColor.HEART, GemColor.HEART)).toBe(ELEMENT_NEUTRAL);
  });

  it('Unrelated elements = neutral', () => {
    expect(getElementMultiplier(GemColor.RED, GemColor.YELLOW)).toBe(ELEMENT_NEUTRAL);
    expect(getElementMultiplier(GemColor.BLUE, GemColor.PURPLE)).toBe(ELEMENT_NEUTRAL);
  });
});
