import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Node as CocosNode } from 'cc';

vi.mock('cc', async () => await import('./fixtures/fake-cocos'));

import { FakeRuleEngine } from '../assets/scripts/core/rule-engine';
import { BoardView } from '../assets/scripts/ui/board/BoardView';
import { GameShell } from '../assets/scripts/ui/GameShell';
import { createCoreGameAdapter } from '../assets/scripts/ui/shell/CoreGameAdapter';
import { GameHudModel } from '../assets/scripts/ui/shell/GameHudModel';
import { GameHudView } from '../assets/scripts/ui/shell/GameHudView';
import { MemoryKeyValueStorage } from '../assets/scripts/ui/shell/AppSettingsModel';
import { F3_CHECKMATE_SEQUENCE } from './fixtures/f3-checkmate-sequence';
import {
  Graphics,
  Label,
  Node,
  resetFakeCocosStats,
} from './fixtures/fake-cocos';

function adapter() {
  const engine = new FakeRuleEngine();
  return createCoreGameAdapter({ engine, now: () => 0 });
}

describe('F7 Cocos runtime cost instrumentation', () => {
  beforeEach(() => resetFakeCocosStats());

  it('keeps the 90-hit-area board static while a move updates one piece node', () => {
    const model = adapter();
    const board = new BoardView(640, 1136, model);
    const initial = board.renderStats;
    const nodesAfterBuild = Node.created;

    expect(board.hitAreaCount).toBe(90);
    expect(initial.fullRebuilds).toBe(1);
    expect(initial.pieceNodesCreated).toBe(32);
    expect(initial.staticNodesCreated).toBe(162);

    expect(model.play({ from: 64, to: 46 }).ok).toBe(true);
    board.setPosition(model.position);

    const afterMove = board.renderStats;
    expect(afterMove.fullRebuilds).toBe(1);
    expect(afterMove.pieceSyncs).toBe(1);
    expect(afterMove.pieceMoves).toBe(1);
    expect(afterMove.pieceRemovals).toBe(0);
    expect(afterMove.pieceNodesCreated).toBe(initial.pieceNodesCreated);
    expect(Node.created).toBe(nodesAfterBuild);

    board.setViewport(640, 1136);
    expect(board.renderStats.fullRebuilds).toBe(1);
  });

  it('synchronizes a shell move exactly once without rebuilding the board', () => {
    const model = adapter();
    const canvas = new Node('Canvas') as unknown as CocosNode;
    const shell = new GameShell(
      canvas,
      model,
      new MemoryKeyValueStorage(),
      { autoAi: false },
    );
    expect(shell.app.enterMode('pve')).toBe(true);

    const nodesAfterBuild = Node.created;
    const before = shell.board.renderStats;

    expect(shell.playMove({ from: 64, to: 46 }).ok).toBe(true);

    const stats = shell.board.renderStats;
    expect(stats.fullRebuilds).toBe(before.fullRebuilds);
    expect(stats.pieceSyncs).toBe(before.pieceSyncs + 1);
    expect(stats.pieceMoves).toBe(before.pieceMoves + 1);
    expect(Node.created).toBe(nodesAfterBuild);
    shell.dispose();
  });

  it('does not redraw stable HUD buttons or labels on an identical render', () => {
    const model = new GameHudModel(adapter(), { now: () => 0 });
    const view = new GameHudView(new Node('Canvas') as unknown as CocosNode, model);
    const state = model.state;

    Graphics.resetStats();
    Label.resetStats();
    view.render(state);
    const firstRenderClearCalls = Graphics.clearCalls;

    Graphics.resetStats();
    Label.resetStats();
    view.render(state);

    expect(firstRenderClearCalls).toBe(3);
    expect(Graphics.clearCalls).toBe(0);
    expect(Label.stringSets).toBe(0);
  });

  it('animates a tapped move through existing piece nodes', () => {
    const model = adapter();
    let committedFrom = -1;
    const holder: { board: BoardView | null } = { board: null };
    const board = new BoardView(640, 1136, model, {
      onMoveCommitted: (move) => {
        committedFrom = move.from;
        const outcome = model.play(move);
        holder.board?.setPosition(model.position);
        return outcome;
      },
    });
    holder.board = board;
    const nodesAfterBuild = Node.created;
    const emitTouch = (square: number): void => {
      const point = board.layoutValue.pointForSquare(square);
      const fakeNode = board.node as unknown as {
        emit(type: string, payload: { getUILocation(): { x: number; y: number } }): void;
      };
      fakeNode.emit('touch-end', {
        getUILocation: () => ({ x: point.x, y: point.y }),
      });
    };

    emitTouch(64);
    emitTouch(46);

    expect(committedFrom).toBe(64);
    expect(board.renderStats.fullRebuilds).toBe(1);
    expect(board.renderStats.pieceMoves).toBe(1);
    expect(board.renderStats.pieceNodesCreated).toBe(32);
    expect(Node.created).toBe(nodesAfterBuild);
  });

  it('reuses a captured piece node when undoing the capture', () => {
    const engine = new FakeRuleEngine();
    const model = createCoreGameAdapter({ engine, now: () => 0 });
    const board = new BoardView(640, 1136, model);
    const captureIndex = F3_CHECKMATE_SEQUENCE.findIndex((move) => move.capture !== undefined);
    expect(captureIndex).toBeGreaterThan(0);

    for (const move of F3_CHECKMATE_SEQUENCE.slice(0, captureIndex)) {
      expect(model.play(move).ok).toBe(true);
      board.setPosition(model.position);
    }
    const capture = F3_CHECKMATE_SEQUENCE[captureIndex];
    expect(model.play(capture).ok).toBe(true);
    board.setPosition(model.position);
    expect(board.renderStats.pieceRemovals).toBe(1);

    expect(model.undo(1)).toBe(true);
    board.setPosition(model.position);

    expect(board.renderStats.fullRebuilds).toBe(1);
    expect(board.renderStats.pieceAdds).toBe(1);
    expect(board.renderStats.pieceNodesReused).toBe(1);
    expect(board.renderStats.pieceNodesCreated).toBe(32);
  });
});
