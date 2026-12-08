/**
 * Runtime-built M1 game shell. Boot.scene intentionally remains a thin Canvas
 * shell; titles, background, board panel and controls are created here.
 */
import {
  Color,
  Graphics,
  Label,
  Layers,
  Node,
  ResolutionPolicy,
  UITransform,
  view,
} from 'cc';
import type { RuleEngine } from '../core/types';
import type { SelectionState } from './board/BoardInteraction';
import { BoardView } from './board/BoardView';

const UI_2D = Layers.Enum.UI_2D;
const TEXT = new Color(244, 230, 205, 255);
const MUTED = new Color(196, 174, 143, 255);
const GOLD = new Color(219, 165, 77, 255);
const PANEL = new Color(47, 31, 19, 225);
const BUTTON = new Color(116, 67, 32, 255);
const BACKGROUND_TOP = new Color(31, 22, 17, 255);
const BACKGROUND_BOTTOM = new Color(13, 10, 8, 255);

function ensureTransform(node: Node, width: number, height: number): UITransform {
  const current = node.getComponent(UITransform);
  if (current !== null) {
    current.setContentSize(width, height);
    current.setAnchorPoint(0.5, 0.5);
    return current;
  }
  const transform = node.addComponent(UITransform);
  transform.setContentSize(width, height);
  transform.setAnchorPoint(0.5, 0.5);
  return transform;
}

function createNode(parent: Node, name: string, width = 0, height = 0): Node {
  const node = new Node(name);
  node.layer = UI_2D;
  parent.addChild(node);
  if (width > 0 && height > 0) {
    ensureTransform(node, width, height);
  }
  return node;
}

function createLabel(
  parent: Node,
  name: string,
  text: string,
  fontSize: number,
  color: Color,
  width: number,
  height: number,
): Label {
  const node = createNode(parent, name, width, height);
  const label = node.addComponent(Label);
  label.string = text;
  label.fontSize = fontSize;
  label.lineHeight = fontSize * 1.2;
  label.color = color;
  label.enableWrapText = false;
  return label;
}

export class GameShell {
  readonly root: Node;
  readonly board: BoardView;
  private readonly canvas: Node;
  private readonly background: Graphics;
  private readonly panel: Graphics;
  private readonly title: Label;
  private readonly subtitle: Label;
  private readonly status: Label;
  private readonly footer: Label;
  private readonly panelNode: Node;
  private readonly flipNode: Node;
  private viewportWidth = 640;
  private viewportHeight = 1136;

  constructor(canvas: Node, engine?: RuleEngine) {
    view.setDesignResolutionSize(640, 1136, ResolutionPolicy.FIXED_WIDTH);
    this.canvas = canvas;
    ensureTransform(canvas, 640, 1136);
    this.root = createNode(canvas, 'M1GameShell', 640, 1136);

    const backgroundNode = createNode(this.root, 'Background', 640, 1136);
    this.background = backgroundNode.addComponent(Graphics);

    this.title = createLabel(this.root, 'Title', '象棋 · 单机对局', 42, TEXT, 560, 64);
    this.subtitle = createLabel(this.root, 'Subtitle', 'M1 · 人机闭环', 18, MUTED, 420, 30);
    this.status = createLabel(this.root, 'Status', '请选择红方棋子', 20, GOLD, 560, 34);

    this.panelNode = createNode(this.root, 'BoardPanel', 620, 700);
    this.panel = this.panelNode.addComponent(Graphics);

    this.footer = createLabel(
      this.root,
      'Footer',
      '点选棋子 · 再次点选取消 · 绿点为合法落点',
      17,
      MUTED,
      580,
      34,
    );

    this.flipNode = createNode(this.root, 'FlipButton', 116, 48);
    const flipBackground = this.flipNode.addComponent(Graphics);
    flipBackground.fillColor = BUTTON;
    flipBackground.roundRect(-58, -24, 116, 48, 16);
    flipBackground.fill();
    createLabel(this.flipNode, 'FlipLabel', '翻转棋盘', 18, TEXT, 106, 34);

    const boardOptions = {
      onSelectionChanged: (selection: SelectionState) => {
        if (selection.selectedSquare === null) {
          this.status.string = '请选择' + this.turnLabel() + '棋子';
        } else {
          this.status.string =
            '已选点 ' +
            String(selection.selectedSquare) +
            ' · 合法落点 ' +
            String(selection.legalMoves.length);
        }
      },
      onMoveCommitted: () => {
        this.status.string = '走子完成 · 轮到' + this.turnLabel();
      },
    };
    this.board =
      engine === undefined
        ? new BoardView(
            this.viewportWidth,
            this.viewportHeight,
            undefined,
            undefined,
            boardOptions,
          )
        : new BoardView(this.viewportWidth, this.viewportHeight, engine, undefined, boardOptions);
    this.flipNode.on(Node.EventType.TOUCH_END, () => {
      this.board.toggleFlip();
      this.status.string = this.board.flipped ? '黑方视角' : '红方视角';
    });
    this.root.addChild(this.board.node);

    this.resize();
  }

  resize(): void {
    const size = view.getVisibleSize();
    this.viewportWidth = Math.max(320, size.width);
    this.viewportHeight = Math.max(480, size.height);
    ensureTransform(this.root, this.viewportWidth, this.viewportHeight);
    const top = this.viewportHeight / 2;
    const bottom = -this.viewportHeight / 2;

    const backgroundNode = this.background.node;
    ensureTransform(backgroundNode, this.viewportWidth, this.viewportHeight);
    this.background.clear();
    this.background.fillColor = BACKGROUND_TOP;
    this.background.rect(
      -this.viewportWidth / 2,
      -this.viewportHeight / 2,
      this.viewportWidth,
      this.viewportHeight,
    );
    this.background.fill();
    this.background.fillColor = BACKGROUND_BOTTOM;
    this.background.rect(-this.viewportWidth / 2, bottom, this.viewportWidth, this.viewportHeight * 0.58);
    this.background.fill();

    this.board.setViewport(this.viewportWidth, this.viewportHeight);
    const layout = this.board.layoutValue;
    const panelWidth = layout.width + layout.step * 0.68;
    const panelHeight = layout.height + layout.step * 0.68;
    ensureTransform(this.panelNode, panelWidth, panelHeight);
    this.panel.clear();
    this.panel.fillColor = PANEL;
    this.panel.roundRect(-panelWidth / 2, -panelHeight / 2, panelWidth, panelHeight, 22);
    this.panel.fill();
    this.panel.strokeColor = new Color(166, 113, 54, 150);
    this.panel.lineWidth = 2;
    this.panel.roundRect(-panelWidth / 2, -panelHeight / 2, panelWidth, panelHeight, 22);
    this.panel.stroke();

    const boardY = -46;
    this.panelNode.setPosition(0, boardY, 0);
    this.board.node.setPosition(0, boardY, 0);
    this.title.node.setPosition(0, top - 70, 0);
    this.subtitle.node.setPosition(0, top - 120, 0);
    this.status.node.setPosition(0, top - 172, 0);
    this.footer.node.setPosition(0, bottom + 64, 0);
    this.flipNode.setPosition(this.viewportWidth / 2 - 76, top - 70, 0);
  }

  private turnLabel(): string {
    return this.board.model.position.side === 0 ? '红方' : '黑方';
  }
}