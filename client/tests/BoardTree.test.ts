import { describe, expect, it } from 'vitest';
import { FakeRuleEngine } from '../assets/scripts/core/rule-engine';
import { BoardLayout } from '../assets/scripts/ui/board/BoardGeometry';
import {
  createBoardTree,
  expectedHitAreaSquares,
  findBoardNodes,
  flattenBoardTree,
} from '../assets/scripts/ui/board/BoardTree';

describe('F1 runtime board node tree', () => {
  it('contains the complete 90-point hit layer and canonical piece tree', () => {
    const engine = new FakeRuleEngine();
    const position = engine.initial();
    const layout = new BoardLayout(640, 1136);
    const tree = createBoardTree(position, layout);

    const hitAreas = findBoardNodes(tree, 'HitArea');
    const pieces = findBoardNodes(tree, 'Piece');
    const grid = findBoardNodes(tree, 'Grid');
    const palace = findBoardNodes(tree, 'Palace');
    const riverLabels = findBoardNodes(tree, 'RiverLabel');

    expect(hitAreas).toHaveLength(90);
    expect(hitAreas.map((node) => node.square)).toEqual(expectedHitAreaSquares());
    expect(pieces).toHaveLength(position.pieces.length);
    expect(new Set(hitAreas.map((node) => `${node.x},${node.y}`)).size).toBe(90);
    expect(grid).toHaveLength(1);
    expect(palace).toHaveLength(1);
    expect(riverLabels).toHaveLength(2);

    expect(flattenBoardTree(tree)).toMatchSnapshot();
  });
});