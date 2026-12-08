/**
 * Runtime Cocos renderer for F1's 9x10 Xiangqi board.
 *
 * Boot.scene contains only the Canvas/Camera shell. Every board, palace, river,
 * piece and hit-area node is created here from the canonical core Position.
 */
import {
  Color,
  Graphics,
  Label,
  Layers,
  Node,
  UITransform,
} from 'cc';
import type { Piece, Position, RuleEngine } from '../../core/types';
import { FakeRuleEngine } from '../../core/rule-engine';
import { BoardLayout, maxHitAreaCenterError } from './BoardGeometry';
import {
  createBoardTree,
  PIECE_GLYPHS,
  type BoardTreeNode,
} from './BoardTree';

const FONT_FAMILY = 'Microsoft YaHei';
const BOARD_FILL = new Color(226, 178, 104, 255);
const BOARD_DARK = new Color(104, 61, 27, 255);
const BOARD_LINE = new Color(96, 54, 24, 255);
const RED = new Color(172, 37, 31, 255);
const BLACK = new Color(34, 31, 29, 255);
const PIECE_FACE = new Color(246, 219, 157, 255);
const PIECE_SHADOW = new Color(70, 38, 16, 130);

interface PieceContext {
  readonly side: 0 | 1;
  readonly kind: Piece['kind'];
}

function ensureTransform(node: Node, width: number, height: number): UITransform {
  const existing = node.getComponent(UITransform);
  if (existing !== null) {
    existing.setContentSize(width, height);
    existing.setAnchorPoint(0.5, 0.5);
    return existing;
  }
  const transform = node.addComponent(UITransform);
  transform.setContentSize(width, height);
  transform.setAnchorPoint(0.5, 0.5);
  return transform;
}

export interface BoardViewOptions {
  readonly flipped?: boolean;
}

export class BoardView {
  readonly node: Node;
  private layout: BoardLayout;
  private flippedValue: boolean;
  private positionValue: Position;
  private readonly engine: RuleEngine;
  private hitAreaCountValue = 0;

  constructor(
    viewportWidth: number,
    viewportHeight: number,
    engine: RuleEngine = new FakeRuleEngine(),
    position?: Position,
    options: BoardViewOptions = {},
  ) {
    this.engine = engine;
    this.layout = new BoardLayout(viewportWidth, viewportHeight);
    this.flippedValue = options.flipped ?? false;
    const source = position ?? engine.initial();
    this.positionValue = engine.fromFen(engine.toFen(source));
    this.node = new Node('BoardRoot');
    this.node.layer = Layers.Enum.UI_2D;
    this.assertGeometry();
    this.rebuildAll();
  }

  get layoutValue(): BoardLayout {
    return this.layout;
  }

  get position(): Position {
    return this.engine.fromFen(this.engine.toFen(this.positionValue));
  }

  get flipped(): boolean {
    return this.flippedValue;
  }

  get hitAreaCount(): number {
    return this.hitAreaCountValue;
  }

  setViewport(width: number, height: number): void {
    this.layout = new BoardLayout(width, height);
    this.assertGeometry();
    this.rebuildAll();
  }

  setPosition(position: Position): void {
    this.positionValue = this.engine.fromFen(this.engine.toFen(position));
    this.rebuildAll();
  }

  setFlipped(flipped: boolean): void {
    if (this.flippedValue === flipped) {
      return;
    }
    this.flippedValue = flipped;
    this.assertGeometry();
    this.rebuildAll();
  }

  toggleFlip(): void {
    this.setFlipped(!this.flippedValue);
  }

  private assertGeometry(): void {
    const normalError = maxHitAreaCenterError(this.layout, false);
    const flippedError = maxHitAreaCenterError(this.layout, true);
    if (normalError !== 0 || flippedError !== 0) {
      throw new Error(
        `board hit-area self-check failed: normal=${normalError} flipped=${flippedError}`,
      );
    }
  }

  private rebuildAll(): void {
    this.node.removeAllChildren();
    this.hitAreaCountValue = 0;
    const tree = createBoardTree(this.positionValue, this.layout, { flipped: this.flippedValue });
    ensureTransform(
      this.node,
      tree.size?.width ?? this.layout.width,
      tree.size?.height ?? this.layout.height,
    );
    for (const child of tree.children) {
      this.materializeNode(child, this.node, null);
    }
  }

  private materializeNode(
    spec: BoardTreeNode,
    parent: Node,
    pieceContext: PieceContext | null,
  ): Node {
    const node = new Node(spec.name);
    node.layer = Layers.Enum.UI_2D;
    parent.addChild(node);
    node.setPosition(spec.x, spec.y, 0);
    if (spec.size !== undefined) {
      ensureTransform(node, spec.size.width, spec.size.height);
    }

    const nextPieceContext: PieceContext | null =
      spec.kind === 'Piece' && spec.side !== undefined && spec.pieceKind !== undefined
        ? { side: spec.side, kind: spec.pieceKind }
        : pieceContext;

    if (spec.kind === 'BoardSurface' && spec.size !== undefined) {
      const artwork = node.addComponent(Graphics);
      artwork.fillColor = BOARD_FILL;
      artwork.roundRect(
        -spec.size.width / 2,
        -spec.size.height / 2,
        spec.size.width,
        spec.size.height,
        this.layout.step * 0.12,
      );
      artwork.fill();
      artwork.strokeColor = BOARD_DARK;
      artwork.lineWidth = Math.max(2, this.layout.step * 0.045);
      artwork.roundRect(
        -spec.size.width / 2,
        -spec.size.height / 2,
        spec.size.width,
        spec.size.height,
        this.layout.step * 0.12,
      );
      artwork.stroke();
    } else if (spec.kind === 'Grid') {
      this.drawSegments(
        node.addComponent(Graphics),
        this.layout.gridSegments(this.flippedValue),
        this.layout.step * 0.026,
      );
    } else if (spec.kind === 'Palace') {
      this.drawSegments(
        node.addComponent(Graphics),
        this.layout.palaceSegments(this.flippedValue),
        this.layout.step * 0.024,
      );
    } else if (spec.kind === 'RiverLabel') {
      this.drawText(node, spec.text ?? '', this.layout.step * 0.36, BOARD_LINE);
    } else if (spec.kind === 'HitArea') {
      this.hitAreaCountValue += 1;
    } else if (spec.kind === 'PieceArtwork' && nextPieceContext !== null) {
      this.drawPieceArtwork(node.addComponent(Graphics), nextPieceContext, this.layout.step * 0.39);
    } else if (spec.kind === 'PieceGlyph' && nextPieceContext !== null) {
      this.drawText(
        node,
        PIECE_GLYPHS[nextPieceContext.side][nextPieceContext.kind],
        this.layout.step * 0.44,
        nextPieceContext.side === 0 ? RED : BLACK,
      );
    }

    for (const child of spec.children) {
      this.materializeNode(child, node, nextPieceContext);
    }
    return node;
  }

  private drawSegments(
    graphics: Graphics,
    segments: ReturnType<BoardLayout['gridSegments']>,
    width: number,
  ): void {
    graphics.strokeColor = BOARD_LINE;
    graphics.lineWidth = width;
    for (const segment of segments) {
      graphics.moveTo(segment.from.x, segment.from.y);
      graphics.lineTo(segment.to.x, segment.to.y);
    }
    graphics.stroke();
  }

  private drawText(node: Node, text: string, fontSize: number, color: Color): void {
    const label = node.addComponent(Label);
    label.string = text;
    label.fontSize = fontSize;
    label.lineHeight = fontSize * 1.08;
    label.color = color;
    label.fontFamily = FONT_FAMILY;
    label.enableWrapText = false;
    if (node.getComponent(UITransform) === null) {
      ensureTransform(node, fontSize * Math.max(2, text.length), fontSize * 1.4);
    }
  }

  private drawPieceArtwork(graphics: Graphics, piece: PieceContext, radius: number): void {
    graphics.fillColor = PIECE_SHADOW;
    graphics.circle(radius * 0.06, -radius * 0.08, radius * 1.03);
    graphics.fill();

    graphics.fillColor = PIECE_FACE;
    graphics.circle(0, 0, radius);
    graphics.fill();

    graphics.strokeColor = piece.side === 0 ? RED : BLACK;
    graphics.lineWidth = Math.max(2, radius * 0.08);
    graphics.circle(0, 0, radius * 0.91);
    graphics.stroke();
    graphics.circle(0, 0, radius * 0.77);
    graphics.stroke();
  }
}