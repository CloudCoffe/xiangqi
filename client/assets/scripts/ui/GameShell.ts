/**
 * Runtime-built M1 game shell.
 *
 * F2 board gestures and F3 HUD controls share one canonical authority:
 * GameShell -> GameHudModel -> CoreGameAdapter -> GameSession/RuleEngine.
 * Boot.scene remains a thin Canvas shell and all UI is constructed here.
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
import type { Move, SaveGame } from '../core/types';
import type { SelectionState } from './board/BoardInteraction';
import { BoardView } from './board/BoardView';
import type { CoreGameAdapter } from './shell/CoreGameAdapter';
import { createCoreGameAdapter } from './shell/CoreGameAdapter';
import { GameHudModel } from './shell/GameHudModel';
import { GameHudView } from './shell/GameHudView';
import { ReplayTimelineModel, type ReplayTimelineState } from './shell/ReplayTimelineModel';
import { ReplayView } from './shell/ReplayView';

const UI_2D = Layers.Enum.UI_2D;
const TEXT = new Color(244, 230, 205, 255);
const MUTED = new Color(196, 174, 143, 255);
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
  label.fontFamily = 'Microsoft YaHei';
  label.color = color;
  label.enableWrapText = false;
  return label;
}

export class GameShell {
  readonly root: Node;
  readonly board: BoardView;
  readonly hud: GameHudModel;
  private readonly adapter: CoreGameAdapter;
  private readonly background: Graphics;
  private readonly panel: Graphics;
  private readonly title: Label;
  private readonly subtitle: Label;
  private readonly panelNode: Node;
  private readonly flipNode: Node;
  private readonly hudView: GameHudView;
  private readonly replayView: ReplayView;
  private replayModel: ReplayTimelineModel | null = null;
  private replayUnsubscribe: (() => void) | null = null;
  private replayModeValue = false;
  private viewportWidth = 640;
  private viewportHeight = 1136;
  private renderedFen = '';

  constructor(canvas: Node, adapter: CoreGameAdapter = createCoreGameAdapter()) {
    this.adapter = adapter;
    view.setDesignResolutionSize(640, 1136, ResolutionPolicy.FIXED_WIDTH);
    ensureTransform(canvas, 640, 1136);
    this.root = createNode(canvas, 'M1GameShell', 640, 1136);

    const backgroundNode = createNode(this.root, 'Background', 640, 1136);
    this.background = backgroundNode.addComponent(Graphics);

    this.title = createLabel(this.root, 'Title', '象棋 · 单机对局', 34, TEXT, 430, 52);
    this.subtitle = createLabel(this.root, 'Subtitle', 'M1 · 人机闭环', 17, MUTED, 420, 26);

    this.panelNode = createNode(this.root, 'BoardPanel', 620, 700);
    this.panel = this.panelNode.addComponent(Graphics);

    this.flipNode = createNode(this.root, 'FlipButton', 116, 44);
    const flipBackground = this.flipNode.addComponent(Graphics);
    flipBackground.fillColor = BUTTON;
    flipBackground.roundRect(-58, -22, 116, 44, 14);
    flipBackground.fill();
    createLabel(this.flipNode, 'FlipLabel', '翻转棋盘', 17, TEXT, 106, 32);

    this.hud = new GameHudModel(adapter);
    this.board = new BoardView(this.viewportWidth, this.viewportHeight, this.hud, {
      onSelectionChanged: (_selection: SelectionState) => {
        // Selection is rendered by BoardView's overlay; the HUD remains the
        // single authority for turn, history and settlement state.
      },
      onMoveCommitted: (move: Move) => this.hud.playMove(move),
    });
    this.root.addChild(this.board.node);

    this.flipNode.on(Node.EventType.TOUCH_END, () => {
      this.board.toggleFlip();
    });

    this.hudView = new GameHudView(this.root, this.hud);
    this.hud.subscribe((state) => {
      if (state.position.fen !== this.renderedFen) {
        this.board.setPosition(state.position);
        this.renderedFen = state.position.fen;
      }
      this.hudView.render(state);
    });
    this.renderedFen = this.hud.state.position.fen;
    this.hudView.render(this.hud.state);

    this.replayView = new ReplayView(this.root, (command) => {
      this.replayModel?.execute(command);
    });

    this.resize();
  }

  get replayMode(): boolean {
    return this.replayModeValue;
  }

  /**
   * F5 seam: load a recorded SaveGame through CoreGameAdapter -> Replay.
   * Replay rendering never mutates the live GameSession.
   */
  openReplay(record: SaveGame): ReplayTimelineState {
    const model = new ReplayTimelineModel(record, this.adapter);
    this.replayUnsubscribe?.();
    this.replayModel = model;
    this.replayModeValue = true;
    this.hudView.node.active = false;
    this.replayView.node.active = true;
    this.board.setInteractionEnabled(false);
    this.title.string = '象棋 · 棋谱回放';
    this.subtitle.string = 'F5 · 逐步复盘';

    const render = (state: ReplayTimelineState): void => {
      this.replayView.render(state);
      this.board.setDisplayPosition(state.position);
      this.renderedFen = state.position.fen;
    };
    this.replayUnsubscribe = model.subscribe(render);
    render(model.state);
    return model.state;
  }

  /** Return the board and HUD to the unchanged live session. */
  closeReplay(): void {
    if (!this.replayModeValue) {
      return;
    }
    this.replayUnsubscribe?.();
    this.replayUnsubscribe = null;
    this.replayModel = null;
    this.replayModeValue = false;
    this.replayView.node.active = false;
    this.hudView.node.active = true;
    this.board.setInteractionEnabled(true);
    this.title.string = '象棋 · 单机对局';
    this.subtitle.string = 'M1 · 人机闭环';
    this.renderedFen = this.hud.state.position.fen;
    this.hudView.render(this.hud.state);
  }

  /** F2/F3 seam: every move advances the canonical HUD/session exactly once. */
  playMove(move: Move): boolean {
    if (this.replayModeValue) {
      return false;
    }
    const result = this.hud.playMove(move);
    if (result.ok) {
      this.board.setPosition(this.hud.state.position);
    }
    return result.ok;
  }

  tick(): void {
    if (!this.replayModeValue) {
      this.hud.tick();
    }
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

    const boardY = -84;
    this.panelNode.setPosition(0, boardY, 0);
    this.board.node.setPosition(0, boardY, 0);
    this.title.node.setPosition(0, top - 38, 0);
    this.subtitle.node.setPosition(0, top - 70, 0);
    this.flipNode.setPosition(this.viewportWidth / 2 - 72, top - 38, 0);
    this.hudView.resize(this.viewportWidth, this.viewportHeight);
    this.replayView.resize(this.viewportWidth, this.viewportHeight);
  }
}