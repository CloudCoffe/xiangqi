import {
  Color,
  Graphics,
  Label,
  Layers,
  Node,
  UITransform,
} from 'cc';
import type { EndgameFlowState } from './EndgameFlowModel';

const UI_2D = Layers.Enum.UI_2D;
const TEXT = new Color(244, 230, 205, 255);
const MUTED = new Color(196, 174, 143, 255);
const GOLD = new Color(227, 174, 83, 255);
const OVERLAY = new Color(0, 0, 0, 185);
const MODAL = new Color(47, 31, 19, 250);
const BUTTON = new Color(116, 67, 32, 255);

export interface EndgameResultCallbacks {
  readonly restart: () => void;
  readonly backToList: () => void;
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

function button(parent: Node, name: string, text: string, width: number): Node {
  const node = createNode(parent, name, width, 50);
  const graphics = node.addComponent(Graphics);
  graphics.fillColor = BUTTON;
  graphics.roundRect(-width / 2, -25, width, 50, 16);
  graphics.fill();
  createLabel(node, `${name}-label`, text, 19, TEXT, width - 18, 32);
  return node;
}

export class EndgameResultView {
  readonly node: Node;
  private readonly shade: Graphics;
  private readonly modal: Graphics;
  private readonly title: Label;
  private readonly detail: Label;
  private readonly replay: Label;
  private readonly restartNode: Node;
  private readonly backNode: Node;
  private width = 640;
  private height = 1136;
  private callbacks: EndgameResultCallbacks | null = null;

  constructor(parent: Node) {
    this.node = createNode(parent, 'EndgameResultRoot', 640, 1136);
    this.node.on(Node.EventType.TOUCH_END, (event: unknown) => {
      if (typeof event === 'object' && event !== null && 'propagationStopped' in event) {
        (event as { propagationStopped: boolean }).propagationStopped = true;
      }
    });
    const shadeNode = createNode(this.node, 'EndgameResultShade', 640, 1136);
    this.shade = shadeNode.addComponent(Graphics);
    const modalNode = createNode(this.node, 'EndgameResultModal', 480, 330);
    this.modal = modalNode.addComponent(Graphics);
    this.title = createLabel(this.node, 'EndgameResultTitle', '', 34, GOLD, 430, 50);
    this.detail = createLabel(this.node, 'EndgameResultDetail', '', 20, TEXT, 430, 54, true);
    this.replay = createLabel(this.node, 'EndgameReplayUnavailable', '', 16, MUTED, 430, 64, true);
    this.restartNode = button(this.node, 'RestartEndgameButton', '重新挑战', 180);
    this.backNode = button(this.node, 'BackToEndgameListButton', '返回关卡', 180);
    this.restartNode.on(Node.EventType.TOUCH_END, () => this.callbacks?.restart());
    this.backNode.on(Node.EventType.TOUCH_END, () => this.callbacks?.backToList());
    this.node.active = false;
    this.resize(640, 1136);
  }

  render(state: EndgameFlowState, callbacks: EndgameResultCallbacks): void {
    this.callbacks = callbacks;
    if (state.phase === 'cleared') {
      this.title.string = '关卡通过';
      this.detail.string = state.persistenceError === null ? '通关进度已保存' : '通关进度保存失败';
      this.detail.color = state.persistenceError === null ? TEXT : GOLD;
    } else if (state.phase === 'challenge-failed') {
      this.title.string = '挑战失败';
      this.detail.string = state.hud?.statusText ?? '可从起始局面重新挑战';
      this.detail.color = TEXT;
    } else if (state.phase === 'start-failed') {
      this.title.string = '残局启动失败';
      this.detail.string = state.error?.message ?? '无法启动该残局';
      this.detail.color = GOLD;
    } else {
      this.title.string = '';
      this.detail.string = '';
    }
    const persistence = state.persistenceError === null ? '' : `\n${state.persistenceError}`;
    this.replay.string = `${state.replay.reason}${persistence}`;
    this.restartNode.active = state.phase !== 'cleared';
  }

  resize(width: number, height: number): void {
    this.width = Math.max(320, width);
    this.height = Math.max(480, height);
    const bottom = -this.height / 2;
    ensureTransform(this.node, this.width, this.height);
    ensureTransform(this.shade.node, this.width, this.height);
    this.shade.clear();
    this.shade.fillColor = OVERLAY;
    this.shade.rect(-this.width / 2, bottom, this.width, this.height);
    this.shade.fill();

    const modalWidth = Math.min(480, this.width - 40);
    const modalHeight = 330;
    ensureTransform(this.modal.node, modalWidth, modalHeight);
    this.modal.clear();
    this.modal.fillColor = MODAL;
    this.modal.roundRect(-modalWidth / 2, -modalHeight / 2, modalWidth, modalHeight, 22);
    this.modal.fill();
    this.modal.strokeColor = GOLD;
    this.modal.lineWidth = 2;
    this.modal.roundRect(-modalWidth / 2, -modalHeight / 2, modalWidth, modalHeight, 22);
    this.modal.stroke();
    this.title.node.setPosition(0, 100, 0);
    this.detail.node.setPosition(0, 48, 0);
    this.replay.node.setPosition(0, -8, 0);
    this.restartNode.setPosition(-98, -112, 0);
    this.backNode.setPosition(98, -112, 0);
  }
}
