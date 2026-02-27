import { COMBO_BASE, COMBO_INCREMENT } from '../constants';

export class ComboTracker {
  private _count: number = 0;

  get count(): number {
    return this._count;
  }

  get multiplier(): number {
    if (this._count <= 0) return COMBO_BASE;
    return COMBO_BASE + (this._count - 1) * COMBO_INCREMENT;
  }

  increment(): void {
    this._count++;
  }

  reset(): void {
    this._count = 0;
  }
}
