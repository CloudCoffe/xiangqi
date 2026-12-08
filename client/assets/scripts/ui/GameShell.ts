/**
 * Runtime-built M1/M2 app shell.
 *
 * Boot.scene owns only Canvas/Camera. F4 constructs the main menu, settings,
 * dependency gates and the F2/F3 game screen here. Every game action still
 * flows through GameHudModel -> CoreGameAdapter -> GameSession/RuleEngine.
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
import { AI_DIFFICULTY_LABELS, type KeyValueStorage } from './shell/AppSettingsModel';
import type { CoreGameAdapter } from './shell/CoreGameAdapter';
import { createCoreGameAdapter } from './shell/CoreGameAdapter';
import { FrontendAppModel, type FrontendAppState } from './shell/FrontendAppModel';
import type { GameHudModel } from './shell/GameHudModel';
import { GameHudView } from './shell/GameHudView';
import { MainMenuView } from './shell/MainMenuView';
import { ModeGateView } from './shell/ModeGateView';
import { ReplayTimelineModel, type ReplayTimelineState } from './shell/ReplayTimelineModel';
import { ReplayView } from './shell/ReplayView';
import { createRuntimeStorage } from './shell/RuntimeStorage';
import { SettingsView } from './shell/SettingsView';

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
  readonly app: FrontendAppModel;
  readonly adapter: CoreGameAdapter;
  private readonly background: Graphics;
  private readonly gameScreen: Node;
  private readonly panel: Graphics;
  private readonly title: Label;
  private readonly subtitle: Label;
  private readonly panelNode: Node;
  private readonly flipNode: Node;
  private readonly gameBackNode: Node;
  private readonly hudView: GameHudView;
  private readonly menuView: MainMenuView;
  private readonly settingsView: SettingsView;
  private readonly gateView: ModeGateView;
  private readonly replayView: ReplayView;
  private replayModel: ReplayTimelineModel | null = null;
  private replayUnsubscribe: (() => void) | null = null;
  private replayModeValue = false;
  private unsubscribeHud: (() => void) | null = null;
  private viewportWidth = 640;
  private viewportHeight = 1136;
  private renderedFen = '';

  constructor(
    canvas: Node,
    adapter: CoreGameAdapter = createCoreGameAdapter(),
    storage: KeyValueStorage = createRuntimeStorage(),
  ) {
    this.adapter = adapter;
    view.setDesignResolutionSize(640, 1136, ResolutionPolicy.FIXED_WIDTH);
    ensureTransform(canvas, 640, 1136);
    this.root = createNode(canvas, 'XiangqiAppShell', 640, 1136);

    const backgroundNode = createNode(this.root, 'Background', 640, 1136);
    this.background = backgroundNode.addComponent(Graphics);

    this.app = new FrontendAppModel(adapter, { storage });
    this.hud = this.app.hud;

    this.gameScreen = createNode(this.root, 'PveGameScreen', 640, 1136);
    this.title = createLabel(this.gameScreen, 'Title', '象棋 · 单机对局', 34, TEXT, 300, 52);
    this.subtitle = createLabel(this.gameScreen, 'Subtitle', 'M1 · 人机', 17, MUTED, 300, 26);

    this.panelNode = createNode(this.gameScreen, 'BoardPanel', 620, 700);
    this.panel = this.panelNode.addComponent(Graphics);

    this.flipNode = createNode(this.gameScreen, 'FlipButton', 116, 44);
    const flipBackground = this.flipNode.addComponent(Graphics);
    flipBackground.fillColor = BUTTON;
    flipBackground.roundRect(-58, -22, 116, 44, 14);
    flipBackground.fill();
    createLabel(this.flipNode, 'FlipLabel', '翻转棋盘', 17, TEXT, 106, 32);

<<<<<<< HEAD
    this.gameBackNode = createNode(this.gameScreen, 'BackToMenuButton', 128, 44);
    const backBackground = this.gameBackNode.addComponent(Graphics);
    backBackground.fillColor = BUTTON;
    backBackground.roundRect(-64, -22, 128, 44, 14);
    backBackground.fill();
    createLabel(this.gameBackNode, 'BackLabel', '返回主菜单', 16, TEXT, 118, 32);

=======
    this.hud = existingHud ?? new GameHudModel(adapter);
    if (this.hud.adapter !== adapter) {
      throw new Error('GameShell HUD and adapter must share one canonical authority');
    }
>>>>>>> a782651f7734d7cc8bfab0aa9033389ba28f701f
    this.board = new BoardView(this.viewportWidth, this.viewportHeight, this.hud, {
      flipped: this.app.settings.state.boardFlipped,
      onSelectionChanged: (_selection: SelectionState) => {
        // Selection is rendered by BoardView's overlay; the HUD remains the
        // single authority for turn, history and settlement state.
      },
      onMoveCommitted: (move: Move) => this.hud.playMove(move),
    });
    this.gameScreen.addChild(this.board.node);

    this.flipNode.on(Node.EventType.TOUCH_END, () => {
      this.board.setFlipped(!this.board.flipped);
      this.app.settings.setBoardFlipped(this.board.flipped);
    });
    this.gameBackNode.on(Node.EventType.TOUCH_END, () => {
      this.app.backToMenu();
    });

    this.hudView = new GameHudView(this.gameScreen, this.hud, () => this.app.backToMenu());
    this.unsubscribeHud = this.hud.subscribe((state) => {
      if (state.position.fen !== this.renderedFen) {
        this.board.setPosition(state.position);
        this.renderedFen = state.position.fen;
      }
      this.hudView.render(state);
    });
    this.renderedFen = this.hud.state.position.fen;
    this.hudView.render(this.hud.state);

    this.menuView = new MainMenuView(
      this.root,
      (mode) => this.app.enterMode(mode),
      () => this.app.openSettings(),
    );
    this.settingsView = new SettingsView(this.root, {
      onBack: () => this.app.backToMenu(),
      onToggleSound: () => this.app.settings.toggleSound(),
      onToggleFlip: () => this.app.settings.toggleBoardFlipped(),
      onNextDifficulty: () => this.app.settings.cycleAiDifficulty(),
      onRequestClear: () => this.app.settings.requestClearData(),
      onConfirmClear: () => this.app.settings.confirmClearData(),
      onCancelClear: () => this.app.settings.cancelClearData(),
    });
    this.gateView = new ModeGateView(this.root, () => this.app.backToMenu());
    this.replayView = new ReplayView(this.root, (command) => {
      this.replayModel?.execute(command);
    });

    this.app.subscribe((state) => this.renderApp(state));
    this.app.settings.subscribe((settings) => {
      this.applyBoardSettings(settings.boardFlipped);
      this.menuView.render(settings);
      this.settingsView.render(settings);
      this.updateGameSubtitle(settings.aiDifficulty);
    });
    this.renderApp(this.app.state);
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
    if (this.app.route !== 'pve' || this.replayModeValue) {
      return false;
    }
    const result = this.hud.playMove(move);
    if (result.ok) {
      this.board.setPosition(this.hud.state.position);
    }
    return result.ok;
  }

  tick(): void {
    if (this.app.route === 'pve' && !this.replayModeValue) {
      this.hud.tick();
    }
  }

  dispose(): void {
    this.unsubscribeHud?.();
    this.unsubscribeHud = null;
    this.root.destroy();
  }

  resize(): void {
    const size = view.getVisibleSize();
    this.viewportWidth = Math.max(320, size.width);
    this.viewportHeight = Math.max(480, size.height);
    ensureTransform(this.root, this.viewportWidth, this.viewportHeight);
    ensureTransform(this.gameScreen, this.viewportWidth, this.viewportHeight);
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
    this.gameBackNode.setPosition(-this.viewportWidth / 2 + 82, top - 38, 0);
    this.flipNode.setPosition(this.viewportWidth / 2 - 72, top - 38, 0);
    this.hudView.resize(this.viewportWidth, this.viewportHeight);

    this.menuView.resize(this.viewportWidth, this.viewportHeight);
    this.settingsView.resize(this.viewportWidth, this.viewportHeight);
    this.gateView.resize(this.viewportWidth, this.viewportHeight);
    this.replayView.resize(this.viewportWidth, this.viewportHeight);
  }

  private renderApp(state: FrontendAppState): void {
    this.gameScreen.active = state.route === 'pve';
    this.menuView.node.active = state.route === 'menu';
    this.settingsView.node.active = state.route === 'settings';
    this.gateView.node.active = state.route === 'endgame' || state.route === 'replay';
    if (state.route === 'endgame' || state.route === 'replay') {
      this.gateView.show(state.route);
    }

    this.applyBoardSettings(state.settings.boardFlipped);
    this.updateGameSubtitle(state.settings.aiDifficulty);
    this.menuView.render(state.settings);
    this.settingsView.render(state.settings);
    this.resize();
  }

  private applyBoardSettings(boardFlipped: boolean): void {
    if (this.board.flipped !== boardFlipped) {
      this.board.setFlipped(boardFlipped);
    }
  }

  private updateGameSubtitle(difficulty: FrontendAppState['settings']['aiDifficulty']): void {
    this.subtitle.string = `人机 · ${AI_DIFFICULTY_LABELS[difficulty]}难度`;
  }
}
