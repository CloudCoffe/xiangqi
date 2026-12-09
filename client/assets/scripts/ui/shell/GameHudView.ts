/** Runtime-built F3 HUD and settlement overlay. */
import {
  Color,
  Graphics,
  Label,
  Layers,
  Node,
  UITransform,
} from 'cc';
import {
  formatElapsedMs,
  type GameHudCommand,
  type GameHudModel,
  type GameHudState,
} from './GameHudModel';

const UI_2D = Layers.Enum.UI_2D;
const TEXT = new Color(244, 230, 205, 255);
const MUTED = new Color(196, 174, 143, 255);
const GOLD = new Color(219, 165, 77, 255);
const PANEL = new Color(47, 31, 19, 225);
const BUTTON = new Color(116, 67, 32, 255);
const BUTTON_DISABLED = new Color(76, 58, 43, 255);
const OVERLAY = new Color(5, 4, 3, 210);
const MODAL = new Color(55, 35, 20, 250);
const PANEL_STROKE = new Color(166, 113, 54, 150);
const FONT_FAMILY = 'Microsoft YaHei';

interface HudButton {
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
  label.lineHeight = fontSize * 1.15;
  label.fontFamily = FONT_FAMILY;
  label.color = color;
  label.enableWrapText = false;
  return label;
}

function setLabelText(label: Label, text: string): void {
  if (label.string !== text) {
    label.string = text;
  }
}

function setNodeActive(node: Node, active: boolean): void {
  if (node.active !== active) {
    node.active = active;
  }
}

function drawPanel(graphics: Graphics, width: number, height: number, radius: number): void {
  graphics.fillColor = PANEL;
  graphics.roundRect(-width / 2, -height / 2, width, height, radius);
  graphics.fill();
  graphics.strokeColor = PANEL_STROKE;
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
  height = 44,
): HudButton {
  const node = createNode(parent, name, width, height);
  const graphics = node.addComponent(Graphics);
  graphics.fillColor = BUTTON;
  graphics.roundRect(-width / 2, -height / 2, width, height, 14);
  graphics.fill();
  const label = createLabel(node, `${name}Label`, text, 17, TEXT, width - 10, height - 8);
  node.on(Node.EventType.TOUCH_END, callback);
  return { node, label, graphics };
}

export class GameHudView {
  readonly node: Node;
  private readonly status: Label;
  private readonly meta: Label;
  private readonly notationTitle: Label;
  private readonly notation: Label;
  private readonly notationPanel: Graphics;
  private readonly notationNode: Node;
  private readonly undoButton: HudButton;
  private readonly resignButton: HudButton;
  private readonly drawButton: HudButton;
  private readonly overlay: Node;
  private readonly overlayGraphics: Graphics;
  private readonly modal: Node;
  private readonly modalGraphics: Graphics;
  private readonly overlayTitle: Label;
  private readonly overlayDetail: Label;
  private readonly acceptDrawNode: Node;
  private readonly declineDrawNode: Node;
  private readonly restartNode: Node;
  private readonly returnToMenuNode: Node;
  private readonly returnToMenuAvailable: boolean;
  private readonly buttonEnabled = new WeakMap<HudButton, boolean>();
  private renderedMoveCount = -1;
  private renderedMetaElapsedMs = -1;
  private viewportWidth = 640;
  private viewportHeight = 1136;

  constructor(
    parent: Node,
    model: GameHudModel,
    onReturnToMenu?: () => void,
    onCommand?: (command: GameHudCommand) => boolean,
  ) {
    const execute = (command: GameHudCommand): boolean => {
      if (onCommand !== undefined) {
        return onCommand(command);
      }
      return model.execute(command);
    };
    this.node = createNode(parent, 'F3Hud', 640, 1136);
    this.status = createLabel(this.node, 'TurnStatus', '红方行棋', 22, GOLD, 560, 32);
    this.meta = createLabel(this.node, 'HudMeta', '步数 0 · 用时 00:00', 17, MUTED, 560, 26);

    this.notationNode = createNode(this.node, 'NotationPanel', 560, 82);
    this.notationPanel = this.notationNode.addComponent(Graphics);
    this.notationTitle = createLabel(this.notationNode, 'NotationTitle', '棋谱 · 0 步', 15, GOLD, 536, 20);
    this.notation = createLabel(this.notationNode, 'Notation', '尚无着法', 13, TEXT, 536, 54);
    this.notation.lineHeight = 14;

    this.undoButton = createButton(this.node, 'UndoThreeButton', '悔棋 3 步', () => {
      execute('undo-three');
    });
    this.resignButton = createButton(this.node, 'ResignButton', '认输', () => {
      execute('resign');
    });
    this.drawButton = createButton(this.node, 'OfferDrawButton', '求和', () => {
      execute('offer-draw');
    });

    this.overlay = createNode(this.node, 'SettlementOverlay', 640, 1136);
    this.overlayGraphics = this.overlay.addComponent(Graphics);
    this.modal = createNode(this.overlay, 'SettlementDialog', 460, 270);
    this.modalGraphics = this.modal.addComponent(Graphics);
    this.overlayTitle = createLabel(this.modal, 'SettlementTitle', '对局结束', 34, GOLD, 420, 50);
    this.overlayDetail = createLabel(this.modal, 'SettlementDetail', '', 20, TEXT, 420, 34);
    this.acceptDrawNode = createButton(this.modal, 'AcceptDrawButton', '同意和棋', () => {
      execute('accept-draw');
    }, 158).node;
    this.declineDrawNode = createButton(this.modal, 'DeclineDrawButton', '继续对局', () => {
      execute('decline-draw');
    }, 158).node;
    this.restartNode = createButton(this.modal, 'RestartButton', '再来一局', () => {
      execute('restart');
    }, 140).node;
    this.returnToMenuAvailable = onReturnToMenu !== undefined;
    this.returnToMenuNode = createButton(this.modal, 'ReturnToMenuButton', '主菜单', () => {
      onReturnToMenu?.();
    }, 140).node;
    setNodeActive(this.returnToMenuNode, this.returnToMenuAvailable);
    setNodeActive(this.overlay, false);

    this.resize(640, 1136);
  }

  render(state: GameHudState): void {
    setLabelText(this.status, state.turnLabel);
    if (
      this.renderedMoveCount !== state.moveCount ||
      this.renderedMetaElapsedMs !== state.elapsedMs
    ) {
      setLabelText(
        this.meta,
        `步数 ${state.moveCount} · 用时 ${formatElapsedMs(state.elapsedMs)}`,
      );
      this.renderedMetaElapsedMs = state.elapsedMs;
    }
    if (this.renderedMoveCount !== state.moveCount) {
      setLabelText(this.notationTitle, `棋谱 · ${state.moveCount} 步`);
      this.renderedMoveCount = state.moveCount;
    }
    setLabelText(this.notation, state.notationText);
    this.setButtonEnabled(this.undoButton, state.canUndo);
    this.setButtonEnabled(this.resignButton, state.canResign);
    this.setButtonEnabled(this.drawButton, state.canOfferDraw);

    const showOverlay = state.phase !== 'active';
    setNodeActive(this.overlay, showOverlay);
    if (!showOverlay) {
      return;
    }
    if (state.phase === 'draw-offer') {
      setLabelText(this.overlayTitle, '求和请求');
      setLabelText(this.overlayDetail, '等待对手回应');
      setNodeActive(this.acceptDrawNode, true);
      setNodeActive(this.declineDrawNode, true);
      setNodeActive(this.restartNode, false);
      setNodeActive(this.returnToMenuNode, false);
    } else {
      setLabelText(this.overlayTitle, state.resultPresentation?.headline ?? '对局结束');
      setLabelText(this.overlayDetail, state.resultPresentation?.detail ?? '对局结束');
      setNodeActive(this.acceptDrawNode, false);
      setNodeActive(this.declineDrawNode, false);
      setNodeActive(this.restartNode, true);
      setNodeActive(this.returnToMenuNode, this.returnToMenuAvailable);
    }
  }

  resize(width: number, height: number): void {
    this.viewportWidth = Math.max(320, width);
    this.viewportHeight = Math.max(480, height);
    ensureTransform(this.node, this.viewportWidth, this.viewportHeight);
    const top = this.viewportHeight / 2;
    const bottom = -this.viewportHeight / 2;
    const notationWidth = Math.min(568, this.viewportWidth - 32);
    const notationHeight = 82;

    this.status.node.setPosition(0, top - 100, 0);
    this.meta.node.setPosition(0, top - 130, 0);
    this.notationNode.setPosition(0, top - 192, 0);
    ensureTransform(this.notationNode, notationWidth, notationHeight);
    this.notationPanel.clear();
    drawPanel(this.notationPanel, notationWidth, notationHeight, 14);
    this.notationTitle.node.setPosition(0, 23, 0);
    this.notation.node.setPosition(0, -10, 0);

    const spacing = 12;
    const buttonWidth = Math.min(124, (this.viewportWidth - 64 - spacing * 2) / 3);
    this.undoButton.node.setPosition(-buttonWidth - spacing, bottom + 42, 0);
    this.resignButton.node.setPosition(0, bottom + 42, 0);
    this.drawButton.node.setPosition(buttonWidth + spacing, bottom + 42, 0);

    ensureTransform(this.overlay, this.viewportWidth, this.viewportHeight);
    this.overlayGraphics.clear();
    this.overlayGraphics.fillColor = OVERLAY;
    this.overlayGraphics.rect(
      -this.viewportWidth / 2,
      -this.viewportHeight / 2,
      this.viewportWidth,
      this.viewportHeight,
    );
    this.overlayGraphics.fill();

    const modalWidth = Math.min(460, this.viewportWidth - 48);
    const modalHeight = 270;
    ensureTransform(this.modal, modalWidth, modalHeight);
    this.modalGraphics.clear();
    this.modalGraphics.fillColor = MODAL;
    this.modalGraphics.roundRect(-modalWidth / 2, -modalHeight / 2, modalWidth, modalHeight, 22);
    this.modalGraphics.fill();
    this.modalGraphics.strokeColor = GOLD;
    this.modalGraphics.lineWidth = 2;
    this.modalGraphics.roundRect(-modalWidth / 2, -modalHeight / 2, modalWidth, modalHeight, 22);
    this.modalGraphics.stroke();
    this.overlayTitle.node.setPosition(0, 65, 0);
    this.overlayDetail.node.setPosition(0, 10, 0);
    this.acceptDrawNode.setPosition(-86, -70, 0);
    this.declineDrawNode.setPosition(86, -70, 0);
    this.restartNode.setPosition(-84, -70, 0);
    this.returnToMenuNode.setPosition(84, -70, 0);
  }

  private setButtonEnabled(button: HudButton, enabled: boolean): void {
    if (this.buttonEnabled.get(button) === enabled) {
      return;
    }
    this.buttonEnabled.set(button, enabled);
    button.graphics.clear();
    button.graphics.fillColor = enabled ? BUTTON : BUTTON_DISABLED;
    const width = button.node.getComponent(UITransform)?.width ?? 124;
    const height = button.node.getComponent(UITransform)?.height ?? 44;
    button.graphics.roundRect(-width / 2, -height / 2, width, height, 14);
    button.graphics.fill();
    button.label.color = enabled ? TEXT : MUTED;
  }
}
