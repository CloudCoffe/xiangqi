/**
 * Pure update cadence gate for low-cost Cocos Component.update loops.
 *
 * Gameplay UI only needs clock/canvas polling a few times per second. Advancing
 * a deterministic elapsed-time accumulator avoids a Date.now()/visible-size
 * pair on every rendered frame while remaining testable without Cocos.
 */
export const SHELL_UPDATE_INTERVAL_MS = 250;

export class UpdateCadence {
  private accumulatedMs = 0;

  constructor(private readonly intervalMs = SHELL_UPDATE_INTERVAL_MS) {
    if (!Number.isFinite(intervalMs) || intervalMs <= 0) {
      throw new Error(`update interval must be a finite positive number, got ${String(intervalMs)}`);
    }
  }

  /** Returns true when the next throttled update is due. */
  advance(deltaMs: number): boolean {
    if (!Number.isFinite(deltaMs) || deltaMs <= 0) {
      return false;
    }
    this.accumulatedMs += deltaMs;
    if (this.accumulatedMs + 1e-9 < this.intervalMs) {
      return false;
    }
    const remainder = (this.accumulatedMs - this.intervalMs) % this.intervalMs;
    this.accumulatedMs = remainder > 0 ? remainder : 0;
    return true;
  }

  reset(): void {
    this.accumulatedMs = 0;
  }
}
