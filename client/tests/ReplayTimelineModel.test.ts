import { describe, expect, it } from 'vitest';
import { FakeRuleEngine } from '../assets/scripts/core/rule-engine';
import { FakeGameSession } from '../assets/scripts/core/session';
import type { Move, Position, SaveGame } from '../assets/scripts/core/types';
import { BoardLayout } from '../assets/scripts/ui/board/BoardGeometry';
import { createBoardTree, findBoardNodes } from '../assets/scripts/ui/board/BoardTree';
import { createCoreGameAdapter } from '../assets/scripts/ui/shell/CoreGameAdapter';
import { ReplayTimelineModel } from '../assets/scripts/ui/shell/ReplayTimelineModel';
import { F5_THIRTY_PLY_MOVES } from './fixtures/f5-thirty-ply-game';

interface RecordedGame {
  readonly recording: SaveGame;
  readonly positions: readonly Position[];
  readonly notations: readonly string[];
}

function recordGame(moves: readonly Move[]): RecordedGame {
  let now = 0;
  const engine = new FakeRuleEngine();
  const session = new FakeGameSession(engine, { id: 'f5-thirty-ply', now: () => now });
  session.start({ mode: 'pve', level: 3 });
  const positions: Position[] = [session.snapshot().position];
  const notations: string[] = [];

  for (const move of moves) {
    const before = session.snapshot().position;
    notations.push(engine.toChinese(move, before));
    const outcome = session.play(move);
    expect(outcome.ok).toBe(true);
    now += 1000;
    positions.push(session.snapshot().position);
  }

  return {
    recording: session.snapshot(),
    positions,
    notations,
  };
}

function createReplay(recorded: RecordedGame): {
  readonly model: ReplayTimelineModel;
  readonly adapter: ReturnType<typeof createCoreGameAdapter>;
} {
  const engine = new FakeRuleEngine();
  const adapter = createCoreGameAdapter({ engine });
  return {
    model: new ReplayTimelineModel(recorded.recording, adapter),
    adapter,
  };
}

function boardSignature(position: Position): unknown[] {
  const layout = new BoardLayout(640, 1136);
  const tree = createBoardTree(position, layout);
  return findBoardNodes(tree, 'Piece').map((piece) => ({
    id: piece.pieceId,
    kind: piece.pieceKind,
    side: piece.side,
    square: piece.square,
  }));
}

function expectRecordedPosition(actual: Position, expected: Position): void {
  expect(actual).toEqual(expected);
  expect(actual.fen).toBe(expected.fen);
  expect(boardSignature(actual)).toEqual(boardSignature(expected));
}

describe('F5 replay timeline', () => {
  it('matches every one of 30 recorded session positions and B7 notation steps', () => {
    expect(F5_THIRTY_PLY_MOVES).toHaveLength(30);
    const recorded = recordGame(F5_THIRTY_PLY_MOVES);
    expect(recorded.recording.moves).toHaveLength(30);
    expect(recorded.positions).toHaveLength(31);
    expect(recorded.notations).toHaveLength(30);

    const { model } = createReplay(recorded);
    expect(model.total).toBe(30);

    for (let step = 0; step <= 30; step += 1) {
      const state = model.state;
      expect(state.step).toBe(step);
      expect(state.total).toBe(30);
      expect(state.sideToMove).toBe(recorded.positions[step].side);
      expectRecordedPosition(state.position, recorded.positions[step]);
      expect(state.statusText).toContain(`第 ${step} / 30 步`);

      if (step === 0) {
        expect(state.currentMove).toBeNull();
        expect(state.notationText).toBe('回放开始');
      } else {
        expect(state.currentMove?.notation).toBe(recorded.notations[step - 1]);
        expect(state.notationText).toContain(recorded.notations[step - 1]);
        expect(state.currentMove?.fen).toBe(recorded.positions[step].fen);
      }

      if (step < 30) {
        expect(model.next()).toBe(true);
      }
    }

    expect(model.next()).toBe(false);
    console.log('F5 replay evidence: 30/30 plies matched session positions and board trees');
  });

  it('navigates forward, back, first and last to exact recorded positions', () => {
    const recorded = recordGame(F5_THIRTY_PLY_MOVES);
    const { model, adapter } = createReplay(recorded);

    expect(model.next()).toBe(true);
    expectRecordedPosition(model.state.position, recorded.positions[1]);
    expect(model.execute('last')).toBe(true);
    expect(model.state.step).toBe(30);
    expect(model.state.statusText).toContain('回放结束');
    expect(model.next()).toBe(false);

    for (let step = 30; step >= 0; step -= 1) {
      expect(model.state.step).toBe(step);
      expectRecordedPosition(model.state.position, recorded.positions[step]);
      if (step > 0) {
        expect(model.previous()).toBe(true);
      }
    }
    expect(model.previous()).toBe(false);
    expect(model.first()).toBe(false);

    expect(model.moveTo(17)).toBe(true);
    expectRecordedPosition(model.state.position, recorded.positions[17]);
    expect(model.last()).toBe(true);
    expectRecordedPosition(model.state.position, recorded.positions[30]);
    expect(model.first()).toBe(true);
    expectRecordedPosition(model.state.position, recorded.positions[0]);
    expect(boardSignature(model.state.position)).toEqual(boardSignature(recorded.positions[0]));
    expect(adapter.position.fen).toBe(new FakeRuleEngine().initial().fen);
  });
});