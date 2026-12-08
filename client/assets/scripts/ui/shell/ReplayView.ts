/** Runtime-built F5 replay controls and notation panel. */
import {
  Color,
  Graphics,
  Label,
  Layers,
  Node,
  UITransform,
} from 'cc';
import type { ReplayCommand, ReplayTimelineState } from './ReplayTimelineModel';

const UI_2D = Layers.Enum.UI_2D;
const TEXT = new Color(244, 230, 205, 255);
const MUTED = new Color(196, 174, 143, 255);
const GOLD = new Color(219, 165, 77, 255);
const PANEL = new Color(47, 31, 19, 225);
const BUTTON = new Color(116, 67, 32, 255);
const BUTTON_DISABLED = new Color(76, 58, 43, 255);
const FONT_FAMILY = 'Microsoft YaHei';

interface ReplayButton {
  readonly node: Node;
  readonly label: Label;
  readonly graphics: Graphics;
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
  fontSize: number,
  color: Color,
  width: number,
  height: number,
): Label {
  const node = createNode(parent, name, width, height);
  const label = node.addComponent(Label);
  label.string = text;
  label.fontSize = fontSize;
  label.lineHeight = fontSize * 1.25;
  label.fontFamily = FONT_FAMILY;
  label.color = color;
  label.enableWrapText = false;
  return label;
}

function drawPanel(graphics: Graphics, width: number, height: number, radius: number): void {
  graphics.fillColor = PANEL;
  graphics.roundRect(-width / 2, -height / 2, width, height, radius);
  graphics.fill();
  graphics.strokeColor = new Color(166, 113, 54, 150);
  graphics.lineWidth = 2;
  graphics.roundRect(-width / 2, -height / 2, width, height, radius);
  graphics.stroke();
}

function createButton(
  parent: Node,
  name: string,
  text: string,
  callback: () => void,
  width = 124,
  height = 48,
): ReplayButton {
  const node = createNode(parent, name, width, height);
  const graphics = node.addComponent(Graphics);
  graphics.fillColor = BUTTON;
  graphics.roundRect(-width / 2, -height / 2, width, height, 14);
  graphics.fill();
  const label = createLabel(node, `${name}Label`, text, 17, TEXT, width - 10, height - 10);
  node.on(Node.EventType.TOUCH_END, callback);
  return { node, label, graphics };
}

export class ReplayView {
  readonly node: Node;
  private readonly status: Label;
  private readonly step: Label;
  private readonly notationTitle: Label;
  private readonly notation: Label;
  private readonly notationPanel: Graphics;
  private readonly notationNode: Node;
  private readonly firstButton: ReplayButton;
  private readonly previousButton: ReplayButton;
  private readonly nextButton: ReplayButton;
  private readonly lastButton: ReplayButton;
  private readonly backButton: ReplayButton;
  private viewportWidth = 640;
  private viewportHeight = 1136;

  constructor(
    parent: Node,
    onCommand: (command: ReplayCommand) => void,
    onBack: () => void = () => undefined,
  ) {
    this.node = createNode(parent, 'F5Replay', 640, 1136);
    this.backButton = createButton(this.node, 'ReplayBackButton', '返回主菜单', onBack, 146, 44);
    this.status = createLabel(this.node, 'ReplayStatus', '回放开始', 20, GOLD, 560, 30);
    this.step = createLabel(this.node, 'ReplayStep', '第 0 / 0 步', 16, MUTED, 560, 24);

    this.notationNode = createNode(this.node, 'ReplayNotationPanel', 568, 126);
    this.notationPanel = this.notationNode.addComponent(Graphics);
    this.notationTitle = createLabel(this.notationNode, 'ReplayNotationTitle', '棋谱', 15, GOLD, 536, 22);
    this.notation = createLabel(this.notationNode, 'ReplayNotation', '回放开始', 14, TEXT, 536, 88);
    this.notation.lineHeight = 21;
    this.notation.enableWrapText = true;

    this.firstButton = createButton(this.node, 'ReplayFirstButton', '|◀ 首步', () => {
      onCommand('first');
    });
    this.previousButton = createButton(this.node, 'ReplayPreviousButton', '◀ 上一步', () => {
      onCommand('previous');
    });
    this.nextButton = createButton(this.node, 'ReplayNextButton', '下一步 ▶', () => {
      onCommand('next');
    });
    this.lastButton = createButton(this.node, 'ReplayLastButton', '末步 ▶|', () => {
      onCommand('last');
    });

    this.node.active = false;
    this.resize(640, 1136);
  }

  render(state: ReplayTimelineState): void {
    this.status.string = state.statusText;
    this.step.string = `${state.turnLabel} · 第 ${state.step} / ${state.total} 步`;
    this.notationTitle.string = `棋谱 · 当前第 ${state.step} 步`;
    this.notation.string = state.notationText;
    this.setButtonEnabled(this.firstButton, state.canStepBack);
    this.setButtonEnabled(this.previousButton, state.canStepBack);
    this.setButtonEnabled(this.nextButton, state.canStepForward);
    this.setButtonEnabled(this.lastButton, state.canStepForward);
  }

  resize(width: number, height: number): void {
    this.viewportWidth = Math.max(320, width);
    this.viewportHeight = Math.max(480, height);
    ensureTransform(this.node, this.viewportWidth, this.viewportHeight);

    const top = this.viewportHeight / 2;
    const bottom = -this.viewportHeight / 2;
    const notationWidth = Math.min(568, this.viewportWidth - 32);
    this.backButton.node.setPosition(-this.viewportWidth / 2 + 82, top - 44, 0);
    const notationHeight = 126;

    this.status.node.setPosition(0, top - 100, 0);
    this.step.node.setPosition(0, top - 130, 0);
    this.notationNode.setPosition(0, top - 206, 0);
    ensureTransform(this.notationNode, notationWidth, notationHeight);
    this.notationPanel.clear();
    drawPanel(this.notationPanel, notationWidth, notationHeight, 14);
    this.notationTitle.node.setPosition(0, 38, 0);
    this.notation.node.setPosition(0, -16, 0);

    const spacing = 8;
    const buttonWidth = Math.min(132, (this.viewportWidth - 32 - spacing * 3) / 4);
    const buttons = [this.firstButton, this.previousButton, this.nextButton, this.lastButton];
    buttons.forEach((button, index) => {
      ensureTransform(button.node, buttonWidth, 48);
      button.node.setPosition((index - 1.5) * (buttonWidth + spacing), bottom + 42, 0);
    });
  }

  private setButtonEnabled(button: ReplayButton, enabled: boolean): void {
    button.graphics.clear();
    button.graphics.fillColor = enabled ? BUTTON : BUTTON_DISABLED;
    const width = button.node.getComponent(UITransform)?.width ?? 124;
    const height = button.node.getComponent(UITransform)?.height ?? 48;
    button.graphics.roundRect(-width / 2, -height / 2, width, height, 14);
    button.graphics.fill();
    button.label.color = enabled ? TEXT : MUTED;
  }
}