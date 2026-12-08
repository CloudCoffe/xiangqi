import { describe, expect, it } from 'vitest';
import {
  SHELL_UPDATE_INTERVAL_MS,
  UpdateCadence,
} from '../assets/scripts/ui/perf/UpdateCadence';

describe('F7 throttled shell updates', () => {
  it('reduces ten seconds of 60 FPS updates to 40 four-hertz observations', () => {
    const cadence = new UpdateCadence();
    let due = 0;
    for (let frame = 0; frame < 600; frame += 1) {
      if (cadence.advance(1000 / 60)) {
        due += 1;
      }
    }

    expect(SHELL_UPDATE_INTERVAL_MS).toBe(250);
    expect(due).toBe(40);
    expect(due).toBeLessThan(600 * 0.07 + 1);
  });

  it('ignores non-positive and non-finite deltas', () => {
    const cadence = new UpdateCadence(100);
    expect(cadence.advance(0)).toBe(false);
    expect(cadence.advance(-1)).toBe(false);
    expect(cadence.advance(Number.NaN)).toBe(false);
    expect(cadence.advance(99)).toBe(false);
    expect(cadence.advance(1)).toBe(true);
  });

  it('does not catch up missed updates after a long pause', () => {
    const cadence = new UpdateCadence(250);
    expect(cadence.advance(10_000)).toBe(true);
    expect(cadence.advance(1)).toBe(false);
  });
});
