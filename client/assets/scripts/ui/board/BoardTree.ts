/**
 * Deterministic description of the runtime board node tree.
 *
 * BoardView materializes this tree into Cocos Nodes. Keeping the description
 * pure makes the F1 node structure snapshot-testable, including the complete
 * 90-node hit-area layer, without loading the Cocos editor.
 */
import type { PieceKind, Position, Side } from '../../core/types';
import { BOARD_FILES, BOARD_RANKS, BOARD_SQUARES, squareAt, type BoardLayout } from './BoardGeometry';

export type BoardTreeKind =
  | 'BoardRoot'
  | 'BoardSurface'
  | 'Grid'
  | 'Palace'
  | 'RiverLabels'
  | 'RiverLabel'
  | 'HitAreas'
  | 'HitArea'
  | 'Pieces'
  | 'Piece'
  | 'PieceArtwork'
  | 'PieceGlyph';

export interface BoardTreeSize {
  readonly width: number;
  readonly height: number;
}

export interface BoardTreeNode {
  readonly name: string;
  readonly kind: BoardTreeKind;
  readonly x: number;
  readonly y: number;
  readonly size?: BoardTreeSize;
  readonly square?: number;
  readonly pieceId?: number;
  readonly pieceKind?: PieceKind;
  readonly side?: Side;
  readonly text?: string;
  readonly children: readonly BoardTreeNode[];
}

export interface BoardTreeOptions {
  readonly flipped?: boolean;
}

export const PIECE_GLYPHS: Readonly<Record<Side, Readonly<Record<PieceKind, string>>>> = {
  0: { K: '帅', A: '仕', B: '相', N: '傌', R: '俥', C: '炮', P: '兵' },
  1: { K: '将', A: '士', B: '象', N: '馬', R: '車', C: '砲', P: '卒' },
};

const PIECE_NAMES: Readonly<Record<PieceKind, string>> = {
  K: 'King',
  A: 'Advisor',
  B: 'Elephant',
  N: 'Horse',
  R: 'Rook',
  C: 'Cannon',
  P: 'Pawn',
};

function squareName(square: number): string {
  return String(square).padStart(2, '0');
}

export interface PieceNodeNameInput {
  readonly id: number;
  readonly kind: PieceKind;
  readonly side: Side;
  readonly sq: number;
}

export function pieceNodeNameFromSquare(
  id: number,
  kind: PieceKind,
  side: Side,
  sq: number,
): string {
  return `Piece_${id}_${squareName(sq)}_${side === 0 ? 'Red' : 'Black'}_${PIECE_NAMES[kind]}`;
}

export function pieceNodeName(piece: PieceNodeNameInput): string {
  return pieceNodeNameFromSquare(piece.id, piece.kind, piece.side, piece.sq);
}

function pointNode(
  name: string,
  kind: BoardTreeKind,
  x: number,
  y: number,
  size?: BoardTreeSize,
): BoardTreeNode {
  const node: BoardTreeNode = { name, kind, x, y, children: [] };
  return size === undefined ? node : { ...node, size };
}

export function createBoardTree(
  position: Position,
  layout: BoardLayout,
  options: BoardTreeOptions = {},
): BoardTreeNode {
  const flipped = options.flipped ?? false;
  if (!Number.isFinite(layout.step) || layout.step <= 0) {
    throw new Error('a valid BoardLayout is required');
  }
  if (!Array.isArray(position.pieces)) {
    throw new Error('a canonical core Position is required');
  }

  const hitAreas: BoardTreeNode[] = [];
  for (let square = 0; square < BOARD_SQUARES; square += 1) {
    const point = layout.pointForSquare(square, flipped);
    hitAreas.push({
      name: `HitArea_${squareName(square)}`,
      kind: 'HitArea',
      x: point.x,
      y: point.y,
      size: { width: layout.step * 0.9, height: layout.step * 0.9 },
      square,
      children: [],
    });
  }

  const pieces = position.pieces
    .slice()
    .sort((left, right) => left.id - right.id)
    .map((piece): BoardTreeNode => {
      const point = layout.pointForSquare(piece.sq, flipped);
      return {
        name: pieceNodeName(piece),
        kind: 'Piece',
        x: point.x,
        y: point.y,
        size: { width: layout.step * 0.78, height: layout.step * 0.78 },
        square: piece.sq,
        pieceId: piece.id,
        pieceKind: piece.kind,
        side: piece.side,
        text: PIECE_GLYPHS[piece.side][piece.kind],
        children: [
          {
            name: 'Artwork',
            kind: 'PieceArtwork',
            x: 0,
            y: 0,
            size: { width: layout.step * 0.78, height: layout.step * 0.78 },
            children: [],
          },
          {
            name: 'Glyph',
            kind: 'PieceGlyph',
            x: 0,
            y: 0,
            size: { width: layout.step * 0.7, height: layout.step * 0.7 },
            text: PIECE_GLYPHS[piece.side][piece.kind],
            children: [],
          },
        ],
      };
    });

  const riverPoints = layout.riverLabelPoints(flipped);
  const riverLabels: BoardTreeNode = {
    name: 'RiverLabels',
    kind: 'RiverLabels',
    x: 0,
    y: 0,
    children: [
      {
        ...pointNode('RiverLabel_Chu', 'RiverLabel', riverPoints[0].x, riverPoints[0].y, {
          width: layout.step * 2.4,
          height: layout.step * 0.55,
        }),
        text: '楚 河',
      },
      {
        ...pointNode('RiverLabel_Han', 'RiverLabel', riverPoints[1].x, riverPoints[1].y, {
          width: layout.step * 2.4,
          height: layout.step * 0.55,
        }),
        text: '漢 界',
      },
    ],
  };

  return {
    name: 'BoardRoot',
    kind: 'BoardRoot',
    x: 0,
    y: 0,
    size: { width: layout.width + layout.step, height: layout.height + layout.step * 1.4 },
    children: [
      {
        name: 'BoardSurface',
        kind: 'BoardSurface',
        x: 0,
        y: 0,
        size: { width: layout.width + layout.step * 0.5, height: layout.height + layout.step * 0.5 },
        children: [
          pointNode('Grid', 'Grid', 0, 0, { width: layout.width, height: layout.height }),
          pointNode('Palace', 'Palace', 0, 0, { width: layout.width, height: layout.height }),
          riverLabels,
          {
            name: 'HitAreas',
            kind: 'HitAreas',
            x: 0,
            y: 0,
            size: { width: layout.width + layout.step, height: layout.height + layout.step },
            children: hitAreas,
          },
          {
            name: 'Pieces',
            kind: 'Pieces',
            x: 0,
            y: 0,
            size: { width: layout.width + layout.step, height: layout.height + layout.step },
            children: pieces,
          },
        ],
      },
    ],
  };
}

export interface FlatBoardNode {
  readonly depth: number;
  readonly name: string;
  readonly kind: BoardTreeKind;
  readonly x: number;
  readonly y: number;
  readonly square?: number;
  readonly pieceId?: number;
  readonly pieceKind?: PieceKind;
  readonly side?: Side;
  readonly text?: string;
}

/** Stable compact projection used by the F1 node-tree snapshot. */
export function flattenBoardTree(root: BoardTreeNode): FlatBoardNode[] {
  const rows: FlatBoardNode[] = [];
  const visit = (node: BoardTreeNode, depth: number): void => {
    const row: FlatBoardNode = {
      depth,
      name: node.name,
      kind: node.kind,
      x: node.x,
      y: node.y,
    };
    if (node.square !== undefined) {
      rows.push({ ...row, square: node.square });
    } else if (node.pieceId !== undefined) {
      const pieceRow: FlatBoardNode = { ...row, pieceId: node.pieceId };
      rows.push({
        ...pieceRow,
        ...(node.pieceKind === undefined ? {} : { pieceKind: node.pieceKind }),
        ...(node.side === undefined ? {} : { side: node.side }),
        ...(node.text === undefined ? {} : { text: node.text }),
      });
    } else if (node.text !== undefined) {
      rows.push({ ...row, text: node.text });
    } else {
      rows.push(row);
    }
    for (const child of node.children) {
      visit(child, depth + 1);
    }
  };
  visit(root, 0);
  return rows;
}

export function findBoardNodes(root: BoardTreeNode, kind: BoardTreeKind): BoardTreeNode[] {
  const matches: BoardTreeNode[] = [];
  const visit = (node: BoardTreeNode): void => {
    if (node.kind === kind) {
      matches.push(node);
    }
    for (const child of node.children) {
      visit(child);
    }
  };
  visit(root);
  return matches;
}

export function expectedHitAreaSquares(): number[] {
  const squares: number[] = [];
  for (let rank = 0; rank < BOARD_RANKS; rank += 1) {
    for (let file = 0; file < BOARD_FILES; file += 1) {
      squares.push(squareAt(file, rank));
    }
  }
  return squares;
}
