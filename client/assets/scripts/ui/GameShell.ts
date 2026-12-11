/**
 * Runtime-built M1/M2 application shell.
 *
 * Boot.scene owns only Canvas/Camera. This is the one router for the F4 menu,
 * PvE, F6 endgame and F5 replay. Every live move and recording reconstruction
 * flows through the same GameHudModel -> CoreGameAdapter -> GameSession/RuleEngine
 * authority. Replay is a read-only projection and never mutates the live session.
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
import type { AiEngine, Move, SaveGame } from '../core/types';
import {
  createAndroidPikafishTransport,
  loadAndroidPikafishResources,
} from '../ai/android-pikafish';
import { SimpleAi } from '../ai/simple-ai';
import { defaultEndgameCatalog } from '../data/endgames';
import { DurableSaveStore } from '../data/save-store';
import type { SelectionState } from './board/BoardInteraction';
import { BoardView } from './board/BoardView';
import { AI_DIFFICULTY_LABELS, type KeyValueStorage } from './shell/AppSettingsModel';
import { AI_TURN_MIN_THINK_MS, AiTurnController } from './shell/AiTurnController';
import type { CoreGameAdapter, CoreMoveOutcome } from './shell/CoreGameAdapter';
import { createCoreGameAdapter } from './shell/CoreGameAdapter';
import { EndgameFlowModel, type EndgameFlowState } from './shell/EndgameFlowModel';
import { EndgameListView } from './shell/EndgameListView';
import { EndgameResultView } from './shell/EndgameResultView';
import {
  FrontendAppModel,
  type FrontendAppState,
  type GameModeId,
} from './shell/FrontendAppModel';
import { GameHudView } from './shell/GameHudView';
import type { GameHudCommand } from './shell/GameHudModel';
import { MainMenuView } from './shell/MainMenuView';
import { ModeGateView } from './shell/ModeGateView';
import { resolveReplayChrome } from './shell/ReplayChromeModel';
import { ReplayTimelineModel, type ReplayTimelineState } from './shell/ReplayTimelineModel';
import {
  inspectReplaySave,
  resolveReplaySave,
  type ReplaySaveAvailability,
} from './shell/ReplaySaveSource';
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
const PANEL_STROKE = new Color(166, 113, 54, 150);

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

export interface GameShellOptions {
  /** Disable for deterministic non-PvE tests. */
  readonly autoAi?: boolean;
  /** Inject a test or platform-specific frozen AiEngine implementation. */
  readonly ai?: AiEngine;
  /** Minimum delay before a PvE AI reply; set 0 in deterministic tests. */
  readonly aiMinThinkMs?: number;
}

export class GameShell {
  readonly root: Node;
  readonly board: BoardView;
  readonly hud: GameHudModelLike;
  readonly app: FrontendAppModel;
  readonly adapter: CoreGameAdapter;
  readonly flow: EndgameFlowModel;
  readonly aiTurn: AiTurnController;
  private readonly aiEngine: AiEngine;
  private readonly saveStore: DurableSaveStore;
  private replayAvailabilityValue: ReplaySaveAvailability;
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
  private readonly listView: EndgameListView;
  private readonly resultView: EndgameResultView;
  private readonly replayView: ReplayView;
  private replayModel: ReplayTimelineModel | null = null;
  private replayUnsubscribe: (() => void) | null = null;
  private replayModeValue = false;
  private unsubscribeHud: (() => void) | null = null;
  private unsubscribeApp: (() => void) | null = null;
  private unsubscribeSettings: (() => void) | null = null;
  private unsubscribeFlow: (() => void) | null = null;
  private viewportWidth = 640;
  private viewportHeight = 1136;
  private renderedFen = '';

  constructor(
    canvas: Node,
    adapter?: CoreGameAdapter,
    storage: KeyValueStorage = createRuntimeStorage(),
    options: GameShellOptions = {},
  ) {
    const endgameCatalog = defaultEndgameCatalog();
    this.adapter = adapter ?? createCoreGameAdapter({ endgames: endgameCatalog });
    this.saveStore = new DurableSaveStore({
      storage,
      titleFor: (game) =>
        game.mode === 'pve' ? '人机对战复盘' : game.mode === 'endgame' ? '残局闯关' : '棋谱复盘',
    });
    this.replayAvailabilityValue = resolveReplaySave(this.saveStore, this.adapter);
    view.setDesignResolutionSize(640, 1136, ResolutionPolicy.FIXED_WIDTH);
    ensureTransform(canvas, 640, 1136);
    this.root = createNode(canvas, 'XiangqiAppShell', 640, 1136);

    const backgroundNode = createNode(this.root, 'Background', 640, 1136);
    this.background = backgroundNode.addComponent(Graphics);

    this.app = new FrontendAppModel(this.adapter, {
      storage,
      capabilities: {
        endgame: { available: false, dependency: '正在加载 B10 残局目录' },
        replay: {
          available: this.replayAvailabilityValue.available,
          dependency: this.replayAvailabilityValue.reason,
        },
      },
      clearAdditionalData: () => this.clearReplayData(),
    });
    this.hud = this.app.hud;
    this.aiEngine = options.ai ?? new SimpleAi(undefined, {
      loadResources: loadAndroidPikafishResources,
      createTransport: createAndroidPikafishTransport,
      startupTimeoutMs: 15_000,
    });
    if (options.ai === undefined) {
      // Load native resources and finish the UCI/NNUE handshake while the user
      // is still in the menu, so a difficult level's first reply is not spent
      // booting the engine or falls back because startup exceeded its search
      // window.
      void this.aiEngine.init().catch(() => undefined);
    }
    this.aiTurn = new AiTurnController({
      hud: this.hud,
      ai: this.aiEngine,
      level: () => this.app.settings.state.aiDifficulty,
      minThinkMs: options.aiMinThinkMs ?? AI_TURN_MIN_THINK_MS,
      enabled: options.autoAi ?? true,
      canStart: () => this.app.route === 'pve',
      onMoveCommitted: (outcome) => {
        if (outcome.ok) {
          this.persistPveReplaySave();
        }
      },
    });
    this.flow = new EndgameFlowModel({
      loadCatalog: async () => endgameCatalog,
      storage,
      hud: this.hud,
      adapterFactory: () => this.adapter,
    });

    this.gameScreen = createNode(this.root, 'PveGameScreen', 640, 1136);
    this.title = createLabel(this.gameScreen, 'Title', '象棋 · 单机对局', 34, TEXT, 430, 52);
    this.subtitle = createLabel(this.gameScreen, 'Subtitle', 'M1 · 人机闭环', 17, MUTED, 430, 26);

    this.panelNode = createNode(this.gameScreen, 'BoardPanel', 620, 700);
    this.panel = this.panelNode.addComponent(Graphics);

    this.flipNode = createNode(this.gameScreen, 'FlipButton', 116, 44);
    const flipBackground = this.flipNode.addComponent(Graphics);
    flipBackground.fillColor = BUTTON;
    flipBackground.roundRect(-58, -22, 116, 44, 14);
    flipBackground.fill();
    createLabel(this.flipNode, 'FlipLabel', '翻转棋盘', 17, TEXT, 106, 32);

    this.gameBackNode = createNode(this.gameScreen, 'BackToMenuButton', 128, 44);
    const backBackground = this.gameBackNode.addComponent(Graphics);
    backBackground.fillColor = BUTTON;
    backBackground.roundRect(-64, -22, 128, 44, 14);
    backBackground.fill();
    createLabel(this.gameBackNode, 'BackLabel', '返回', 16, TEXT, 118, 32);

    this.board = new BoardView(this.viewportWidth, this.viewportHeight, this.hud, {
      flipped: this.app.settings.state.boardFlipped,
      onSelectionChanged: (_selection: SelectionState) => {
        // BoardView renders selection; the HUD/session remains the sole authority.
      },
      onMoveCommitted: (move: Move) => this.playMove(move),
    });
    this.gameScreen.addChild(this.board.node);

    this.flipNode.on(Node.EventType.TOUCH_END, () => {
      this.board.setFlipped(!this.board.flipped);
      this.app.settings.setBoardFlipped(this.board.flipped);
    });
    this.gameBackNode.on(Node.EventType.TOUCH_END, () => this.handleBack());

    this.hudView = new GameHudView(
      this.gameScreen,
      this.hud,
      () => this.handleBack(),
      (command) => this.executeGameCommand(command),
    );
    this.unsubscribeHud = this.hud.subscribe((state) => {
      if (!this.replayModeValue && state.position.fen !== this.renderedFen) {
        this.board.setPosition(state.position);
        this.renderedFen = state.position.fen;
      }
      this.hudView.render(state);
      this.refreshModeCapabilities();
    });
    this.renderedFen = this.hud.state.position.fen;
    this.hudView.render(this.hud.state);
    this.aiTurn.subscribe(() => this.syncAiTurnUi());

    this.menuView = new MainMenuView(
      this.root,
      (mode) => this.selectMode(mode),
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
    this.listView = new EndgameListView(this.root);
    this.resultView = new EndgameResultView(this.root);
    this.replayView = new ReplayView(
      this.root,
      (command) => this.replayModel?.execute(command),
      () => this.closeReplay(),
    );

    this.unsubscribeApp = this.app.subscribe((state) => this.renderApp(state));
    this.unsubscribeSettings = this.app.settings.subscribe(() => {
      const state = this.app.state;
      this.applyBoardSettings(state.settings.boardFlipped);
      this.refreshModeCapabilities();
      this.menuView.render(this.app.state.modes, this.app.state.settings);
      this.settingsView.render(this.app.state.settings);
      this.syncAiTurnUi();
    });
    this.unsubscribeFlow = this.flow.subscribe((state) => this.renderEndgame(state));

    this.renderEndgame(this.flow.state);
    this.renderApp(this.app.state);
    void this.loadEndgames();
  }

  get replayMode(): boolean {
    return this.replayModeValue;
  }

  /** Current subtitle text, exposed as the AI-thinking acceptance seam. */
  get subtitleText(): string {
    return this.subtitle.string;
  }

  /**
   * F5 seam. PvE recordings start from the canonical initial Position and use
   * the frozen Replay contract. Endgame recordings are refused because SaveGame
   * has no starting Position field.
   */
  openReplay(record: SaveGame): ReplayTimelineState | null {
    this.aiTurn.cancel('replay');
    const persisted = this.saveStore.load(record.id);
    if (persisted === null) {
      this.refreshModeCapabilities();
      return null;
    }
    const availability = inspectReplaySave(persisted, this.adapter);
    if (!availability.available) {
      this.flow.openReplay(persisted, () => undefined);
      return null;
    }
    const model = new ReplayTimelineModel(persisted, this.adapter);
    this.replayUnsubscribe?.();
    this.replayModel = model;
    this.replayModeValue = true;
    this.app.enterMode('replay');
    this.hudView.node.active = false;
    this.replayView.node.active = true;
    this.gateView.node.active = false;
    this.listView.node.active = false;
    this.resultView.node.active = false;
    this.gameScreen.active = true;
    this.board.setInteractionEnabled(false);
    this.title.string = '象棋 · 棋谱回放';
    this.subtitle.string = 'F5 · 逐步复盘';

    const render = (state: ReplayTimelineState): void => {
      this.replayView.render(state);
      this.board.setDisplayPosition(state.position);
      this.renderedFen = state.position.fen;
      this.subtitle.string = `F5 · 第 ${state.step} / ${state.total} 步`;
    };
    this.replayUnsubscribe = model.subscribe(render);
    render(model.state);
    return model.state;
  }

  /** Direct replay load seam; a cleared save id always resolves to not-found. */
  loadReplay(id: string): ReplayTimelineState | null {
    const record = this.saveStore.load(id);
    if (record === null) {
      this.refreshModeCapabilities();
      return null;
    }
    return this.openReplay(record);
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
    this.renderedFen = this.hud.state.position.fen;
    this.board.setPosition(this.hud.state.position);
    this.hudView.render(this.hud.state);
    this.app.backToMenu();
  }

  /** F2/F3 seam: every live move advances the canonical HUD/session once. */
  playMove(move: Move): CoreMoveOutcome {
    const pveHumanTurn = this.app.route !== 'pve' || this.hud.state.sideToMove === 0;
    const canPlay =
      !this.replayModeValue &&
      !this.aiTurn.state.thinking &&
      pveHumanTurn &&
      (this.app.route === 'pve' ||
        (this.app.route === 'endgame' && this.flow.state.phase === 'playing'));
    if (!canPlay) {
      const position = this.hud.state.position;
      return {
        ok: false,
        before: position,
        after: position,
        move: null,
        captured: null,
        result: this.hud.state.result,
        fen: position.fen,
      };
    }
    // GameHudModel publishes synchronously; the subscription above is the only
    // board synchronization path, so a move never reconciles the board twice.
    const result = this.hud.playMove(move);
    if (result.ok) {
      this.persistPveReplaySave();
      if (this.app.route === 'pve') {
        this.aiTurn.notifyHumanMove(result);
      }
    }
    return result;
  }

  /** HUD command seam; every control invalidates any in-flight AI request first. */
  executeGameCommand(command: GameHudCommand): boolean {
    const reason =
      command === 'undo-three'
        ? 'undo'
        : command === 'resign'
          ? 'resign'
          : command === 'restart'
            ? 'restart'
            : 'draw-offer';
    this.aiTurn.cancel(reason);
    const executed = this.hud.execute(command);
    if (executed && command === 'decline-draw') {
      this.aiTurn.requestIfReady();
    }
    this.syncAiTurnUi();
    return executed;
  }

  tick(): void {
    const live =
      !this.replayModeValue &&
      (this.app.route === 'pve' ||
        (this.app.route === 'endgame' && this.flow.state.phase === 'playing'));
    if (live) {
      this.hud.tick();
    }
  }

  dispose(): void {
    this.aiTurn.dispose();
    this.aiEngine.dispose();
    this.unsubscribeHud?.();
    this.unsubscribeApp?.();
    this.unsubscribeSettings?.();
    this.unsubscribeFlow?.();
    this.replayUnsubscribe?.();
    this.flow.dispose();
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
    this.panel.strokeColor = PANEL_STROKE;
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
    this.listView.resize(this.viewportWidth, this.viewportHeight);
    this.resultView.resize(this.viewportWidth, this.viewportHeight);
    this.replayView.resize(this.viewportWidth, this.viewportHeight);
  }

  private async loadEndgames(): Promise<void> {
    await this.flow.load();
    this.refreshModeCapabilities();
  }

  private selectMode(mode: GameModeId): void {
    if (mode !== 'pve') {
      this.aiTurn.cancel(mode === 'endgame' ? 'endgame' : 'replay');
    }
    const entry = this.app.state.modes.find((candidate) => candidate.id === mode);
    if (entry === undefined || !entry.available) {
      return;
    }
    if (mode === 'pve') {
      this.app.enterMode('pve');
      return;
    }
    if (mode === 'endgame') {
      this.app.enterMode('endgame');
      return;
    }
    this.replayAvailabilityValue = resolveReplaySave(this.saveStore, this.adapter);
    if (this.replayAvailabilityValue.available && this.replayAvailabilityValue.save !== null) {
      this.openReplay(this.replayAvailabilityValue.save);
      return;
    }
    this.refreshModeCapabilities();
  }

  private handleBack(): void {
    this.aiTurn.cancel(this.app.route === 'endgame' ? 'endgame' : 'menu');
    if (this.replayModeValue) {
      this.closeReplay();
      return;
    }
    if (this.app.route === 'endgame') {
      this.flow.backToList();
      return;
    }
    this.app.backToMenu();
  }

  private renderEndgame(state: EndgameFlowState): void {
    this.listView.render(state, {
      selectLevel: (levelId) => {
        this.aiTurn.cancel('endgame');
        this.flow.selectLevel(levelId);
      },
      startSelected: () => {
        this.aiTurn.cancel('endgame');
        this.flow.startSelected();
      },
      retry: () => {
        this.aiTurn.cancel('endgame');
        void this.flow.retry();
      },
      backToMenu: () => {
        this.aiTurn.cancel('endgame');
        this.flow.backToList();
        this.app.backToMenu();
      },
    });
    if (
      state.phase === 'challenge-failed' ||
      state.phase === 'cleared' ||
      state.phase === 'start-failed'
    ) {
      this.resultView.render(state, {
        restart: () => {
          this.aiTurn.cancel('restart');
          this.flow.restartChallenge();
        },
        backToList: () => {
          this.aiTurn.cancel('endgame');
          this.flow.backToList();
        },
      });
    }
    this.renderApp(this.app.state);
    this.refreshModeCapabilities();
  }

  private renderApp(state: FrontendAppState): void {
    if (state.route !== 'pve' && (this.aiTurn.state.thinking || this.aiTurn.state.error !== null)) {
      this.aiTurn.cancel('route-change');
    }
    const endgame = this.flow.state;
    const replayChrome = resolveReplayChrome(state.route, this.replayModeValue);
    const endgamePlaying =
      endgame.phase === 'playing' ||
      endgame.phase === 'challenge-failed' ||
      endgame.phase === 'cleared' ||
      endgame.phase === 'start-failed';
    const showGame =
      state.route === 'pve' ||
      (state.route === 'endgame' && endgamePlaying) ||
      (state.route === 'replay' && this.replayModeValue);

    this.gameScreen.active = showGame;
    this.gameBackNode.active = replayChrome.gameScreenBackActive;
    this.menuView.node.active = state.route === 'menu';
    this.settingsView.node.active = state.route === 'settings';
    this.listView.node.active = state.route === 'endgame' && !endgamePlaying;
    this.resultView.node.active =
      state.route === 'endgame' &&
      (endgame.phase === 'challenge-failed' ||
        endgame.phase === 'cleared' ||
        endgame.phase === 'start-failed');
    this.gateView.node.active = state.route === 'replay' && !this.replayModeValue;
    this.replayView.node.active = replayChrome.replayViewActive;
    this.hudView.node.active = showGame && !this.replayModeValue;

    this.applyBoardInteractionState();

    if (state.route === 'menu') {
      this.menuView.render(state.modes, state.settings);
    } else if (state.route === 'settings') {
      this.settingsView.render(state.settings);
    } else if (state.route === 'pve') {
      this.title.string = '象棋 · 单机对局';
      this.updateGameSubtitle(state.settings.aiDifficulty);
    } else if (state.route === 'endgame') {
      this.title.string = '象棋 · 残局闯关';
      this.subtitle.string = endgame.activeLevel?.title ?? 'B10 · 残局目录';
    } else if (!this.replayModeValue) {
      const replayCapability = state.modes.find((entry) => entry.id === 'replay');
      this.gateView.showUnavailable(
        '暂无可用棋谱',
        '完成一局人机对战后，可从已保存的标准开局棋谱进入 F5 逐步回放。',
        replayCapability?.dependency ?? '完成一局人机对战后可回放',
      );
    }

    this.applyBoardSettings(state.settings.boardFlipped);
    this.resize();
  }

  private refreshModeCapabilities(): void {
    const endgame = this.flow.state;
    const endgameReady =
      endgame.phase === 'ready' ||
      endgame.phase === 'playing' ||
      endgame.phase === 'challenge-failed' ||
      endgame.phase === 'cleared' ||
      endgame.phase === 'start-failed';
    const endgameDependency =
      endgame.error?.message ??
      (endgame.phase === 'loading'
        ? '正在加载 B10 残局目录'
        : endgame.phase === 'empty'
          ? 'B10 残局目录为空'
          : 'B10 残局目录不可用');
    this.replayAvailabilityValue = resolveReplaySave(this.saveStore, this.adapter);

    this.app.setModeCapabilities({
      endgame: { available: endgameReady, dependency: endgameReady ? null : endgameDependency },
      replay: {
        available: this.replayAvailabilityValue.available,
        dependency: this.replayAvailabilityValue.reason,
      },
    });
  }

  private clearReplayData(): boolean {
    if (!this.saveStore.clear()) {
      return false;
    }
    this.replayUnsubscribe?.();
    this.replayUnsubscribe = null;
    this.replayModel = null;
    this.replayModeValue = false;
    return true;
  }

  private persistPveReplaySave(): void {
    const record = this.adapter.snapshot();
    if (record.mode !== 'pve' || record.moves.length === 0) {
      return;
    }
    if (this.saveStore.save(record)) {
      this.refreshModeCapabilities();
    }
  }

  private applyBoardSettings(boardFlipped: boolean): void {
    if (this.board.flipped !== boardFlipped) {
      this.board.setFlipped(boardFlipped);
    }
  }

  private syncAiTurnUi(): void {
    const state = this.app.state;
    if (state.route === 'pve') {
      this.updateGameSubtitle(state.settings.aiDifficulty);
    }
    this.applyBoardInteractionState();
  }

  private applyBoardInteractionState(): void {
    const endgame = this.flow.state;
    const interactive =
      !this.replayModeValue &&
      !this.aiTurn.state.thinking &&
      this.aiTurn.state.error === null &&
      (this.app.route === 'pve' ||
        (this.app.route === 'endgame' && endgame.phase === 'playing'));
    this.board.setInteractionEnabled(interactive);
  }

  private updateGameSubtitle(difficulty: FrontendAppState['settings']['aiDifficulty']): void {
    const difficultyText = AI_DIFFICULTY_LABELS[difficulty] + '难度';
    const text = this.aiTurn.state.thinking
      ? 'AI 思考中 · ' + difficultyText
      : this.aiTurn.state.error !== null
        ? 'AI 走棋失败 · ' + difficultyText + ' · 可悔棋或重开'
        : '人机 · ' + difficultyText;
    if (this.subtitle.string !== text) {
      this.subtitle.string = text;
    }
  }
}

/** Structural type keeps GameShell decoupled from concrete HUD construction. */
type GameHudModelLike = FrontendAppModel['hud'];
