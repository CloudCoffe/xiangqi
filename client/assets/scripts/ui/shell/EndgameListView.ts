import {
  Color,
  Graphics,
  Label,
  Layers,
  Node,
  UITransform,
} from 'cc';
import type { EndgameFlowPhase, EndgameFlowState } from './EndgameFlowModel';

const UI_2D = Layers.Enum.UI_2D;
const TEXT = new Color(244, 230, 205, 255);
const MUTED = new Color(196, 174, 143, 255);
const GOLD = new Color(227, 174, 83, 255);
const PANEL = new Color(47, 31, 19, 235);
const CARD = new Color(84, 49, 27, 255);
const CARD_SELECTED = new Color(139, 79, 36, 255);
const BUTTON = new Color(116, 67, 32, 255);
const BUTTON_DISABLED = new Color(70, 53, 42, 255);
const BACKGROUND_TOP = new Color(31, 22, 17, 255);
const BACKGROUND_BOTTOM = new Color(13, 10, 8, 255);

interface LevelCard {
  readonly node: Node;
  readonly graphics: Graphics;
  readonly label: Label;
}

export interface EndgameListCallbacks {
  readonly selectLevel: (levelId: string) => void;
  readonly startSelected: () => void;
  readonly retry: () => void;
  readonly backToMenu: () => void;
}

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
  size: number,
  color: Color,
  width: number,
  height: number,
  wrap = false,
): Label {
  const node = createNode(parent, name, width, height);
  const label = node.addComponent(Label);
  label.string = text;
  label.fontSize = size;
  label.lineHeight = size * 1.25;
  label.fontFamily = 'Microsoft YaHei';
  label.color = color;
  label.enableWrapText = wrap;
  return label;
}

function drawPanel(graphics: Graphics, width: number, height: number, color = PANEL): void {
  graphics.clear();
  graphics.fillColor = color;
  graphics.roundRect(-width / 2, -height / 2, width, height, 20);
  graphics.fill();
  graphics.strokeColor = GOLD;
  graphics.lineWidth = 2;
  graphics.roundRect(-width / 2, -height / 2, width, height, 20);
  graphics.stroke();
}

function levelTitle(level: EndgameFlowState['levels'][number]): string {
  const short = level.title.includes('：') ? level.title.split('：')[1] : level.title;
  const stars = '★'.repeat(level.difficulty);
  return `${String(level.ordinal).padStart(2, '0')}  ${short}\n${stars}${level.cleared ? ' · 已通关' : ''}`;
}

function listMessage(phase: EndgameFlowPhase, errorMessage: string | null): string {
  switch (phase) {
    case 'loading':
      return '正在加载残局关卡…';
    case 'empty':
      return '暂无残局关卡';
    case 'invalid':
      return '残局配置无效';
    case 'load-failed':
      return '残局加载失败';
    case 'ready':
      return '选择关卡后开始挑战';
    default:
      return errorMessage ?? '残局列表已关闭';
  }
}

export class EndgameListView {
  readonly node: Node;
  private readonly background: Graphics;
  private readonly panel: Graphics;
  private readonly title: Label;
  private readonly status: Label;
  private readonly detail: Label;
  private readonly warning: Label;
  private readonly cardsRoot: Node;
  private readonly startNode: Node;
  private readonly startGraphics: Graphics;
  private readonly startLabel: Label;
  private readonly retryNode: Node;
  private readonly retryGraphics: Graphics;
  private readonly retryLabel: Label;
  private readonly backNode: Node;
  private readonly backGraphics: Graphics;
  private readonly cards = new Map<string, LevelCard>();
  private cardsSignature = '';
  private width = 640;
  private height = 1136;
  private callbacks: EndgameListCallbacks | null = null;
  private selectedId: string | null = null;

  constructor(parent: Node) {
    this.node = createNode(parent, 'EndgameListRoot', 640, 1136);
    const backgroundNode = createNode(this.node, 'EndgameBackground', 640, 1136);
    this.background = backgroundNode.addComponent(Graphics);
    const panelNode = createNode(this.node, 'EndgameListPanel', 600, 930);
    this.panel = panelNode.addComponent(Graphics);
    this.title = createLabel(this.node, 'EndgameTitle', '残局闯关', 36, TEXT, 520, 54);
    this.status = createLabel(this.node, 'EndgameStatus', '正在加载残局关卡…', 20, MUTED, 540, 30);
    this.detail = createLabel(this.node, 'EndgameDetail', '', 18, GOLD, 540, 54, true);
    this.warning = createLabel(this.node, 'EndgameWarning', '', 16, GOLD, 540, 46, true);
    this.cardsRoot = createNode(this.node, 'EndgameLevels', 560, 570);

    this.startNode = createNode(this.node, 'StartEndgameButton', 240, 52);
    this.startGraphics = this.startNode.addComponent(Graphics);
    this.startLabel = createLabel(this.startNode, 'StartEndgameLabel', '开始挑战', 20, TEXT, 220, 34);
    this.startNode.on(Node.EventType.TOUCH_END, () => this.callbacks?.startSelected());

    this.retryNode = createNode(this.node, 'RetryEndgameButton', 220, 50);
    this.retryGraphics = this.retryNode.addComponent(Graphics);
    this.retryLabel = createLabel(this.retryNode, 'RetryEndgameLabel', '重试加载', 19, TEXT, 200, 32);
    this.retryNode.on(Node.EventType.TOUCH_END, () => this.callbacks?.retry());

    this.backNode = createNode(this.node, 'BackToMenuFromEndgames', 146, 44);
    this.backGraphics = this.backNode.addComponent(Graphics);
    createLabel(this.backNode, 'BackToMenuFromEndgamesLabel', '返回主菜单', 17, TEXT, 134, 30);
    this.backNode.on(Node.EventType.TOUCH_END, () => this.callbacks?.backToMenu());

    this.resize(640, 1136);
  }

  render(state: EndgameFlowState, callbacks: EndgameListCallbacks): void {
    this.callbacks = callbacks;
    this.selectedId = state.selectedLevelId;
    this.status.string = listMessage(state.phase, state.error?.message ?? null);
    this.detail.string = state.error?.message ?? (state.phase === 'empty' ? '数据源未提供可挑战关卡。' : '');
    this.warning.string = state.progressWarning ?? '';
    this.syncCards(state);

    const listReady = state.phase === 'ready';
    const selected = state.selectedLevelId !== null && state.levels.some((level) => level.id === state.selectedLevelId);
    this.startNode.active = listReady;
    this.retryNode.active = state.phase === 'invalid' || state.phase === 'load-failed' || state.phase === 'empty';
    this.retryLabel.string = state.phase === 'empty' ? '重新检查' : '重试加载';
    this.drawActionButton(this.startGraphics, this.startLabel, selected, true);
    this.drawActionButton(this.retryGraphics, this.retryLabel, true, false);

    for (const level of state.levels) {
      const card = this.cards.get(level.id);
      if (card === undefined) {
        continue;
      }
      card.label.string = levelTitle(level);
      const highlighted = level.id === state.selectedLevelId;
      card.graphics.clear();
      card.graphics.fillColor = highlighted ? CARD_SELECTED : CARD;
      card.graphics.roundRect(-64, -50, 128, 100, 14);
      card.graphics.fill();
      if (highlighted) {
        card.graphics.strokeColor = GOLD;
        card.graphics.lineWidth = 2;
        card.graphics.roundRect(-64, -50, 128, 100, 14);
        card.graphics.stroke();
      }
      card.label.color = level.cleared ? GOLD : TEXT;
    }
  }

  resize(width: number, height: number): void {
    this.width = Math.max(320, width);
    this.height = Math.max(480, height);
    const top = this.height / 2;
    const bottom = -this.height / 2;
    ensureTransform(this.node, this.width, this.height);
    ensureTransform(this.background.node, this.width, this.height);
    this.background.clear();
    this.background.fillColor = BACKGROUND_TOP;
    this.background.rect(-this.width / 2, bottom, this.width, this.height);
    this.background.fill();
    this.background.fillColor = BACKGROUND_BOTTOM;
    this.background.rect(-this.width / 2, bottom, this.width, this.height * 0.58);
    this.background.fill();

    const panelWidth = Math.min(600, this.width - 24);
    const panelHeight = Math.min(930, this.height - 36);
    ensureTransform(this.panel.node, panelWidth, panelHeight);
    drawPanel(this.panel, panelWidth, panelHeight);
    this.title.node.setPosition(0, top - 48, 0);
    this.status.node.setPosition(0, top - 92, 0);
    this.detail.node.setPosition(0, top - 128, 0);
    this.warning.node.setPosition(0, top - 176, 0);
    ensureTransform(this.cardsRoot, Math.min(560, panelWidth - 24), 570);
    this.cardsRoot.setPosition(0, 20, 0);
    this.startNode.setPosition(0, bottom + 52, 0);
    this.retryNode.setPosition(0, bottom + 52, 0);
    this.backNode.setPosition(-this.width / 2 + 82, top - 44, 0);
    this.backGraphics.clear();
    this.backGraphics.fillColor = BUTTON;
    this.backGraphics.roundRect(-73, -22, 146, 44, 14);
    this.backGraphics.fill();
    this.layoutCards();
  }

  private syncCards(state: EndgameFlowState): void {
    const signature = state.levels.map((level) => level.id).join('|');
    if (signature === this.cardsSignature) {
      return;
    }
    this.cards.clear();
    this.cardsRoot.removeAllChildren();
    for (const level of state.levels) {
      const node = createNode(this.cardsRoot, level.id, 128, 100);
      const graphics = node.addComponent(Graphics);
      const label = createLabel(node, `${level.id}-label`, levelTitle(level), 14, TEXT, 116, 76, true);
      node.on(Node.EventType.TOUCH_END, () => {
        if (this.callbacks !== null) {
          this.callbacks.selectLevel(level.id);
        }
      });
      this.cards.set(level.id, { node, graphics, label });
    }
    this.cardsSignature = signature;
    this.layoutCards();
  }

  private layoutCards(): void {
    if (this.cards.size === 0) {
      return;
    }
    const cardWidth = Math.min(128, (Math.min(560, this.width - 72) - 30) / 4);
    const cardHeight = 100;
    const gapX = 10;
    const gapY = 8;
    const columns = 4;
    const totalWidth = columns * cardWidth + (columns - 1) * gapX;
    const startX = -totalWidth / 2 + cardWidth / 2;
    let index = 0;
    for (const [cardId, card] of this.cards) {
      const column = index % columns;
      const row = Math.floor(index / columns);
      const x = startX + column * (cardWidth + gapX);
      const y = 230 - row * (cardHeight + gapY);
      card.node.setPosition(x, y, 0);
      ensureTransform(card.node, cardWidth, cardHeight);
      card.graphics.clear();
      card.graphics.fillColor = cardId === this.selectedId ? CARD_SELECTED : CARD;
      card.graphics.roundRect(-cardWidth / 2, -cardHeight / 2, cardWidth, cardHeight, 14);
      card.graphics.fill();
      ensureTransform(card.label.node, cardWidth - 12, cardHeight - 20);
      index += 1;
    }
  }

  private drawActionButton(
    graphics: Graphics,
    label: Label,
    enabled: boolean,
    primary: boolean,
  ): void {
    const width = primary ? 240 : 220;
    const height = primary ? 52 : 50;
    graphics.clear();
    graphics.fillColor = enabled ? BUTTON : BUTTON_DISABLED;
    graphics.roundRect(-width / 2, -height / 2, width, height, 16);
    graphics.fill();
    label.color = enabled ? TEXT : MUTED;
  }
}
