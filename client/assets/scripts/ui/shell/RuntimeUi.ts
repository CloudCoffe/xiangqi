/** Small runtime-only Cocos UI primitives shared by F4 screens. */
import {
  Color,
  Graphics,
  Label,
  Layers,
  Node,
  UITransform,
} from 'cc';

export const UI_2D = Layers.Enum.UI_2D;
export const TEXT = new Color(244, 230, 205, 255);
export const MUTED = new Color(196, 174, 143, 255);
export const GOLD = new Color(219, 165, 77, 255);
export const RED = new Color(178, 63, 45, 255);
export const PANEL = new Color(47, 31, 19, 225);
export const PANEL_DARK = new Color(25, 18, 13, 235);
export const BUTTON = new Color(116, 67, 32, 255);
export const BUTTON_LOCKED = new Color(70, 53, 39, 255);
export const BUTTON_DANGER = new Color(137, 48, 39, 255);
export const OVERLAY = new Color(5, 4, 3, 215);
export const FONT_FAMILY = 'Microsoft YaHei';

export interface RuntimeButton {
  readonly node: Node;
  readonly label: Label;
  readonly graphics: Graphics;
}

export function ensureTransform(node: Node, width: number, height: number): UITransform {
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

export function createNode(parent: Node, name: string, width = 0, height = 0): Node {
  const node = new Node(name);
  node.layer = UI_2D;
  parent.addChild(node);
  if (width > 0 && height > 0) {
    ensureTransform(node, width, height);
  }
  return node;
}

export function createLabel(
  parent: Node,
  name: string,
  text: string,
  fontSize: number,
  color: Color,
  width: number,
  height: number,
  wrap = false,
): Label {
  const node = createNode(parent, name, width, height);
  const label = node.addComponent(Label);
  label.string = text;
  label.fontSize = fontSize;
  label.lineHeight = fontSize * 1.25;
  label.fontFamily = FONT_FAMILY;
  label.color = color;
  label.enableWrapText = wrap;
  return label;
}

export function drawPanel(
  graphics: Graphics,
  width: number,
  height: number,
  radius: number,
  fillColor: Color = PANEL,
  strokeColor: Color = new Color(166, 113, 54, 150),
): void {
  graphics.clear();
  graphics.fillColor = fillColor;
  graphics.roundRect(-width / 2, -height / 2, width, height, radius);
  graphics.fill();
  graphics.strokeColor = strokeColor;
  graphics.lineWidth = 2;
  graphics.roundRect(-width / 2, -height / 2, width, height, radius);
  graphics.stroke();
}

export function paintButton(button: RuntimeButton, color: Color, textColor: Color = TEXT): void {
  const transform = button.node.getComponent(UITransform);
  const width = transform?.width ?? 160;
  const height = transform?.height ?? 48;
  button.graphics.clear();
  button.graphics.fillColor = color;
  button.graphics.roundRect(-width / 2, -height / 2, width, height, 14);
  button.graphics.fill();
  button.label.color = textColor;
}

export function createButton(
  parent: Node,
  name: string,
  text: string,
  callback: () => void,
  width = 180,
  height = 48,
  fontSize = 19,
): RuntimeButton {
  const node = createNode(parent, name, width, height);
  const graphics = node.addComponent(Graphics);
  const label = createLabel(node, `${name}Label`, text, fontSize, TEXT, width - 12, height - 8);
  const button = { node, label, graphics };
  paintButton(button, BUTTON);
  node.on(Node.EventType.TOUCH_END, callback);
  return button;
}
