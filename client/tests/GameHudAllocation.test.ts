import { describe, expect, it } from 'vitest';
import {
  formatNotationText,
  type HudMoveRecord,
} from '../assets/scripts/ui/shell/GameHudModel';

describe('F7 HUD presentation allocations', () => {
  it('formats only the latest four fullmoves from a long game', () => {
    const records: HudMoveRecord[] = Array.from({ length: 1000 }, (_, index) => ({
      index: index + 1,
      side: index % 2 === 0 ? 0 : 1,
      move: { from: 0, to: 1 },
      notation: `m${index + 1}`,
      fen: `fen-${index + 1}`,
    }));

    const lines = formatNotationText(records).split('\n');

    expect(lines).toHaveLength(5);
    expect(lines[0]).toBe('…');
    expect(lines[1]).toBe('497. m993   m994');
    expect(lines[4]).toBe('500. m999   m1000');
  });
});
