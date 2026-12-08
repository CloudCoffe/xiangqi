/**
 * Runtime Cocos view for the F1 board and F2 board interaction.
 *
 * Boot.scene contains only the Canvas/Camera shell. This class creates every
 * board, piece, river, palace, hint and hit-area node at runtime.
 */
import {
  Color,
  Graphics,
  Label,
  Layers,
  Node,
  UIOpacity,
  UITransform,
  Vec3,
  tween,
  type EventTouch,
} from 'cc';
import type { Move, Piece, Position } from '../../core/types';
import { BoardLayout, maxHitAreaCenterError } from './BoardGeometry';
import {
  BoardInteraction,
  type BoardMoveAuthority,
  type BoardMoveResult,
  type SelectionState,
} from './BoardInteraction';
import {
  createBoardTree,
  findBoardNodes,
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
const HINT = new Color(35, 118, 71, 225);
const CAPTURE_HINT = new Color(184, 51, 39, 230);
const SELECT = new Color(255, 196, 45, 255);

interface PieceContext {
  readonly side: 0 | 1;
  readonly kind: Piece['kind'];
}

function isEventTouch(value: unknown): value is EventTouch {
  return (
    typeof value === 'object' &&
    value !== null &&
    'getUILocation' in value &&
    typeof (value as EventTouch).getUILocation === 'function'
  );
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
  /** Commit the selected canonical Move through the single HUD/session path. */
  readonly onMoveCommitted?: (move: Move) => BoardMoveResult;
  readonly onSelectionChanged?: (selection: SelectionState) => void;
}

export class BoardView {
  readonly node: Node;
  readonly model: BoardInteraction;
  private layout: BoardLayout;
  private flippedValue: boolean;
  private readonly options: BoardViewOptions;
  private piecesLayer: Node | null = null;
  private overlay: Graphics | null = null;
  private readonly pieceNodes = new Map<number, Node>();
  private hitAreaCountValue = 0;
  private animating = false;
  private interactionEnabledValue = true;
  private displayPositionValue: Position | null = null;

  constructor(
    viewportWidth: number,
    viewportHeight: number,
    authority: BoardMoveAuthority,
    options: BoardViewOptions = {},
  ) {
    this.layout = new BoardLayout(viewportWidth, viewportHeight);
    this.flippedValue = options.flipped ?? false;
    this.options = options;
    this.node = new Node('BoardRoot');
    this.node.layer = Layers.Enum.UI_2D;
    this.model = new BoardInteraction(authority);
    this.assertGeometry();
    this.rebuildAll();
    this.node.on(Node.EventType.TOUCH_END, (event: unknown) => {
      if (isEventTouch(event)) {
        this.handleTouch(event);
      }
    });
  }

  get layoutValue(): BoardLayout {
    return this.layout;
  }

  get flipped(): boolean {
    return this.flippedValue;
  }

  get hitAreaCount(): number {
    return this.hitAreaCountValue;
  }

  get interactionEnabled(): boolean {
    return this.interactionEnabledValue;
  }

  /**
   * Runtime self-check hooks used by acceptance evidence. The test suite proves
   * zero center error for all 90 points; these values expose the same invariant.
   */
  get normalHitAreaCenterError(): number {
    return maxHitAreaCenterError(this.layout, false);
  }

  get flippedHitAreaCenterError(): number {
    return maxHitAreaCenterError(this.layout, true);
  }

  setViewport(width: number, height: number): void {
    this.layout = new BoardLayout(width, height);
    this.assertGeometry();
    this.animating = false;
    this.rebuildAll();
  }

  /** Re-render after the shell pushes the HUD/session Position to the board. */
  setPosition(position: Position): void {
    if (position.fen !== this.model.position.fen) {
      throw new Error('board Position diverged from the canonical HUD/session Position');
    }
    this.rebuildAll();
  }

  /** Disable move gestures while a replay presentation owns the board. */
  setInteractionEnabled(enabled: boolean): void {
    if (this.interactionEnabledValue === enabled) {
      return;
    }
    this.interactionEnabledValue = enabled;
    this.displayPositionValue = null;
    this.animating = false;
    this.model.cancelSelection();
    this.rebuildAll();
  }

  /** Render a replay frame without changing the live GameSession authority. */
  setDisplayPosition(position: Position): void {
    if (this.interactionEnabledValue) {
      throw new Error('display-only Position requires disabled board interaction');
    }
    this.displayPositionValue = position;
    this.rebuildAll();
  }

  setFlipped(flipped: boolean): void {
    if (this.animating || this.flippedValue === flipped) {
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
    this.pieceNodes.clear();
    this.hitAreaCountValue = 0;
    this.piecesLayer = null;
    this.overlay = null;

    const tree = createBoardTree(this.currentBoardPosition(), this.layout, { flipped: this.flippedValue });
    ensureTransform(
      this.node,
      tree.size?.width ?? this.layout.width,
      tree.size?.height ?? this.layout.height,
    );

    for (const child of tree.children) {
      this.materializeNode(child, this.node, null);
    }

    const overlayNode = new Node('InteractionOverlay');
    overlayNode.layer = Layers.Enum.UI_2D;
    ensureTransform(
      overlayNode,
      this.layout.width + this.layout.step,
      this.layout.height + this.layout.step,
    );
    this.node.addChild(overlayNode);
    this.overlay = overlayNode.addComponent(Graphics);
    this.redrawSelection();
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
    } else if (spec.kind === 'Pieces') {
      this.piecesLayer = node;
    } else if (spec.kind === 'Piece' && spec.pieceId !== undefined) {
      this.pieceNodes.set(spec.pieceId, node);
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

  private redrawSelection(): void {
    if (this.overlay === null) {
      return;
    }
    const graphics = this.overlay;
    graphics.clear();
    const selected = this.model.selectedSquare;
    if (selected === null) {
      return;
    }

    const selectedPoint = this.layout.pointForSquare(selected, this.flippedValue);
    graphics.strokeColor = SELECT;
    graphics.lineWidth = Math.max(3, this.layout.step * 0.075);
    graphics.circle(selectedPoint.x, selectedPoint.y, this.layout.step * 0.42);
    graphics.stroke();

    for (const move of this.model.legalMoves) {
      const point = this.layout.pointForSquare(move.to, this.flippedValue);
      if (move.capture !== undefined) {
        graphics.strokeColor = CAPTURE_HINT;
        graphics.lineWidth = Math.max(3, this.layout.step * 0.065);
        graphics.circle(point.x, point.y, this.layout.step * 0.39);
        graphics.stroke();
      } else {
        graphics.fillColor = HINT;
        graphics.circle(point.x, point.y, this.layout.step * 0.125);
        graphics.fill();
      }
    }
  }

  private handleTouch(event: EventTouch): void {
    if (!this.interactionEnabledValue || this.animating) {
      return;
    }
    const transform = this.node.getComponent(UITransform);
    if (transform === null) {
      return;
    }
    const location = event.getUILocation();
    const local = transform.convertToNodeSpaceAR(new Vec3(location.x, location.y, 0));
    const square = this.layout.nearestSquare(local, this.flippedValue);
    if (square === null) {
      return;
    }

    const interaction = this.model.handleSquare(square);
    this.options.onSelectionChanged?.(interaction.selection);
    this.redrawSelection();
    if (interaction.move !== null) {
      const result = this.options.onMoveCommitted?.(interaction.move);
      if (result?.ok) {
        this.animateMove(result);
      } else {
        this.rebuildAll();
      }
    }
  }

  private createPieceVisual(piece: Piece, square: number): Node {
    const point = this.layout.pointForSquare(square, this.flippedValue);
    const root = new Node(`MoveGhost_${piece.id}_${square}`);
    root.layer = Layers.Enum.UI_2D;
    this.node.addChild(root);
    root.setPosition(point.x, point.y, 0);
    ensureTransform(root, this.layout.step * 0.78, this.layout.step * 0.78);
    this.drawPieceArtwork(
      root.addComponent(Graphics),
      { side: piece.side, kind: piece.kind },
      this.layout.step * 0.39,
    );
    const glyph = new Node('Glyph');
    glyph.layer = Layers.Enum.UI_2D;
    root.addChild(glyph);
    ensureTransform(glyph, this.layout.step * 0.7, this.layout.step * 0.7);
    this.drawText(
      glyph,
      PIECE_GLYPHS[piece.side][piece.kind],
      this.layout.step * 0.44,
      piece.side === 0 ? RED : BLACK,
    );
    return root;
  }

  private animateMove(result: BoardMoveResult): void {
    if (!result.ok) {
      return;
    }
    const movingPiece = result.before.pieces.find((piece) => piece.sq === result.move.from);
    if (movingPiece === undefined) {
      this.rebuildPieces();
      return;
    }

    const movingGhost = this.createPieceVisual(movingPiece, result.move.from);
    const capturedGhost =
      result.captured === null ? null : this.createPieceVisual(result.captured, result.captured.sq);
    const destination = this.layout.pointForSquare(result.move.to, this.flippedValue);
    const landedNode = this.pieceNodes.get(movingPiece.id);
    const landedOpacity =
      landedNode === undefined
        ? null
        : landedNode.getComponent(UIOpacity) ?? landedNode.addComponent(UIOpacity);
    if (landedOpacity !== null) {
      landedOpacity.opacity = 0;
    }
    this.animating = true;

    if (capturedGhost !== null) {
      const opacity =
        capturedGhost.getComponent(UIOpacity) ?? capturedGhost.addComponent(UIOpacity);
      tween(capturedGhost)
        .to(0.14, { scale: new Vec3(0.25, 0.25, 1) })
        .call(() => capturedGhost.destroy())
        .start();
      tween(opacity).to(0.14, { opacity: 0 }).start();
    }

    tween(movingGhost)
      .to(0.18, { position: new Vec3(destination.x, destination.y, 0) })
      .call(() => {
        movingGhost.destroy();
        this.animating = false;
        if (landedOpacity !== null) {
          landedOpacity.opacity = 255;
        }
        this.redrawSelection();
      })
      .start();
  }

  private currentBoardPosition(): Position {
    return this.displayPositionValue ?? this.model.position;
  }

  private rebuildPieces(): void {
    for (const node of this.pieceNodes.values()) {
      node.destroy();
    }
    this.pieceNodes.clear();
    if (this.piecesLayer === null) {
      this.rebuildAll();
      return;
    }

    const tree = createBoardTree(this.currentBoardPosition(), this.layout, { flipped: this.flippedValue });
    for (const spec of findBoardNodes(tree, 'Piece')) {
      this.materializeNode(spec, this.piecesLayer, null);
    }
    this.redrawSelection();
  }
}