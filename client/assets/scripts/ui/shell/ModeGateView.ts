/** Explicit dependency-gated destinations for F5/F6 entries that do not exist yet. */
import { Graphics, type Node } from 'cc';
import {
  BUTTON_LOCKED,
  GOLD,
  MUTED,
  PANEL_DARK,
  RED,
  TEXT,
  createButton,
  createLabel,
  createNode,
  drawPanel,
  ensureTransform,
  type RuntimeButton,
} from './RuntimeUi';
import {
  getGameModeEntry,
  type GameModeId,
} from './FrontendAppModel';

export class ModeGateView {
  readonly node: Node;
  private readonly backButton: RuntimeButton;
  private readonly badge: ReturnType<typeof createLabel>;
  private readonly title: ReturnType<typeof createLabel>;
  private readonly detail: ReturnType<typeof createLabel>;
  private readonly dependency: ReturnType<typeof createLabel>;
  private readonly panel: Node;
  private readonly panelGraphics: Graphics;
  private viewportWidth = 640;
  private viewportHeight = 1136;

  constructor(parent: Node, onBack: () => void) {
    this.node = createNode(parent, 'F4ModeGate', 640, 1136);
    this.backButton = createButton(this.node, 'BackButton', '返回主菜单', onBack, 180, 50, 18);
    this.badge = createLabel(this.node, 'Badge', '依赖未就绪', 17, RED, 200, 30);
    this.title = createLabel(this.node, 'Title', '', 42, TEXT, 520, 58);
    this.detail = createLabel(this.node, 'Detail', '', 19, MUTED, 500, 60, true);
    this.panel = createNode(this.node, 'DependencyPanel', 520, 190);
    this.panelGraphics = this.panel.addComponent(Graphics);
    this.dependency = createLabel(this.panel, 'Dependency', '', 20, GOLD, 460, 100, true);
    this.resize(640, 1136);
  }

  show(mode: Exclude<GameModeId, 'pve'>): void {
    const entry = getGameModeEntry(mode);
    this.title.string = entry.title;
    this.detail.string = '该入口已保留，但当前缺少依赖任务，暂不伪造可玩的残局或复盘流程。';
    this.dependency.string = `依赖：${entry.dependency ?? '待后续任务'}`;
  }

  resize(width: number, height: number): void {
    this.viewportWidth = Math.max(320, width);
    this.viewportHeight = Math.max(480, height);
    ensureTransform(this.node, this.viewportWidth, this.viewportHeight);
    const top = this.viewportHeight / 2;
    const panelWidth = Math.min(520, this.viewportWidth - 48);

    this.backButton.node.setPosition(-this.viewportWidth / 2 + 112, top - 44, 0);
    this.badge.node.setPosition(0, top - 120, 0);
    this.title.node.setPosition(0, top - 178, 0);
    this.detail.node.setPosition(0, top - 246, 0);
    ensureTransform(this.panel, panelWidth, 190);
    this.panel.setPosition(0, top - 400, 0);
    drawPanel(this.panelGraphics, panelWidth, 190, 22, PANEL_DARK, BUTTON_LOCKED);
    this.dependency.node.setPosition(0, 0, 0);
  }
}
