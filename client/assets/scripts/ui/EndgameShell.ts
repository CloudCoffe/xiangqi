/**
 * Runtime F6 shell. The list is visible while B10 loads, then a selected
 * challenge mounts the existing board/HUD against the same CoreGameAdapter.
 */
import {
  Layers,
  Node,
  ResolutionPolicy,
  UITransform,
  view,
} from 'cc';
import { GameShell } from './GameShell';
import type { EndgameFlowState } from './shell/EndgameFlowModel';
import { EndgameFlowModel } from './shell/EndgameFlowModel';
import { EndgameListView } from './shell/EndgameListView';
import { EndgameResultView } from './shell/EndgameResultView';

const UI_2D = Layers.Enum.UI_2D;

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

function createNode(parent: Node, name: string): Node {
  const node = new Node(name);
  node.layer = UI_2D;
  parent.addChild(node);
  return node;
}

export class EndgameShell {
  readonly root: Node;
  readonly flow: EndgameFlowModel;
  private readonly gameHost: Node;
  private readonly listView: EndgameListView;
  private readonly resultView: EndgameResultView;
  private gameShell: GameShell | null = null;
  private viewportWidth = 640;
  private viewportHeight = 1136;

  constructor(canvas: Node, flow: EndgameFlowModel = new EndgameFlowModel()) {
    view.setDesignResolutionSize(640, 1136, ResolutionPolicy.FIXED_WIDTH);
    ensureTransform(canvas, 640, 1136);
    this.root = createNode(canvas, 'F6EndgameShell');
    ensureTransform(this.root, 640, 1136);

    this.gameHost = createNode(this.root, 'EndgameGameHost');
    this.listView = new EndgameListView(this.root);
    this.resultView = new EndgameResultView(this.root);
    this.flow = flow;

    this.flow.subscribe((state) => this.render(state));
    this.render(this.flow.state);
    void this.flow.load();
  }

  tick(): void {
    if (this.gameShell !== null) {
      this.gameShell.tick();
    }
  }

  resize(): void {
    const size = view.getVisibleSize();
    this.viewportWidth = Math.max(320, size.width);
    this.viewportHeight = Math.max(480, size.height);
    ensureTransform(this.root, this.viewportWidth, this.viewportHeight);
    this.listView.resize(this.viewportWidth, this.viewportHeight);
    this.resultView.resize(this.viewportWidth, this.viewportHeight);
    this.gameShell?.resize();
  }

  dispose(): void {
    this.flow.dispose();
    this.gameShell?.dispose();
    this.gameShell = null;
    this.root.destroy();
  }

  private render(state: EndgameFlowState): void {
    this.listView.render(state, {
      selectLevel: (levelId) => {
        this.flow.selectLevel(levelId);
      },
      startSelected: () => {
        this.flow.startSelected();
      },
      retry: () => {
        void this.flow.retry();
      },
    });

    const showGame =
      this.flow.hud !== null &&
      (state.phase === 'playing' ||
        state.phase === 'challenge-failed' ||
        state.phase === 'cleared' ||
        state.phase === 'start-failed');
    if (showGame) {
      this.mountGame();
    }
    this.gameHost.active = showGame;
    this.listView.node.active = !showGame;
    this.resultView.node.active =
      state.phase === 'challenge-failed' || state.phase === 'cleared' || state.phase === 'start-failed';
    if (this.resultView.node.active) {
      this.resultView.render(state, {
        restart: () => {
          this.flow.restartChallenge();
        },
        backToList: () => {
          this.flow.backToList();
        },
      });
    }
    this.resize();
  }

  private mountGame(): void {
    const hud = this.flow.hud;
    if (hud === null) {
      return;
    }
    if (this.gameShell !== null && this.gameShell.hud === hud) {
      return;
    }
    if (this.gameShell !== null) {
      this.gameShell.dispose();
    }
    this.gameShell = new GameShell(this.gameHost, hud.adapter, hud);
  }
}
