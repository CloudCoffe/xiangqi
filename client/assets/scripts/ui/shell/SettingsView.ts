/** F4 settings screen with explicit two-step local-data clearing. */
import { Graphics, type Node } from 'cc';
import {
  BUTTON_DANGER,
  GOLD,
  MUTED,
  OVERLAY,
  PANEL_DARK,
  TEXT,
  createButton,
  createLabel,
  createNode,
  drawPanel,
  ensureTransform,
  paintButton,
  type RuntimeButton,
} from './RuntimeUi';
import {
  AI_DIFFICULTY_LABELS,
  type AppSettingsState,
} from './AppSettingsModel';

interface SettingsRow {
  readonly node: Node;
  readonly graphics: Graphics;
  readonly title: ReturnType<typeof createLabel>;
  readonly detail: ReturnType<typeof createLabel>;
  readonly button: RuntimeButton;
}

export interface SettingsViewActions {
  readonly onBack: () => void;
  readonly onToggleSound: () => void;
  readonly onToggleFlip: () => void;
  readonly onNextDifficulty: () => void;
  readonly onRequestClear: () => void;
  readonly onConfirmClear: () => void;
  readonly onCancelClear: () => void;
}

export class SettingsView {
  readonly node: Node;
  private readonly backButton: RuntimeButton;
  private readonly title: ReturnType<typeof createLabel>;
  private readonly subtitle: ReturnType<typeof createLabel>;
  private readonly soundRow: SettingsRow;
  private readonly flipRow: SettingsRow;
  private readonly difficultyRow: SettingsRow;
  private readonly clearRow: SettingsRow;
  private readonly overlay: Node;
  private readonly overlayGraphics: Graphics;
  private readonly modal: Node;
  private readonly modalGraphics: Graphics;
  private readonly confirmTitle: ReturnType<typeof createLabel>;
  private readonly confirmDetail: ReturnType<typeof createLabel>;
  private readonly confirmButton: RuntimeButton;
  private readonly cancelButton: RuntimeButton;
  private viewportWidth = 640;
  private viewportHeight = 1136;

  constructor(parent: Node, actions: SettingsViewActions) {
    this.node = createNode(parent, 'F4Settings', 640, 1136);
    this.backButton = createButton(this.node, 'BackButton', '返回', actions.onBack, 120, 46, 18);
    this.title = createLabel(this.node, 'Title', '设置', 42, TEXT, 480, 58);
    this.subtitle = createLabel(this.node, 'Subtitle', '修改后会立即保存到本机', 16, MUTED, 520, 26);
    this.soundRow = this.createRow('Sound', '音效', '对局提示音开关', actions.onToggleSound);
    this.flipRow = this.createRow('Flip', '棋盘方向', '翻转后黑方位于屏幕下方', actions.onToggleFlip);
    this.difficultyRow = this.createRow('Difficulty', 'AI 难度', '点击循环切换五档', actions.onNextDifficulty);
    this.clearRow = this.createRow(
      'ClearData',
      '清除本地数据',
      '删除本机设置与已保存数据，需再次确认',
      actions.onRequestClear,
    );
    paintButton(this.clearRow.button, BUTTON_DANGER);
    this.clearRow.button.label.string = '清除';

    this.overlay = createNode(this.node, 'ClearConfirmation', 640, 1136);
    this.overlayGraphics = this.overlay.addComponent(Graphics);
    this.modal = createNode(this.overlay, 'ConfirmDialog', 500, 300);
    this.modalGraphics = this.modal.addComponent(Graphics);
    this.confirmTitle = createLabel(this.modal, 'ConfirmTitle', '再次确认清除', 31, GOLD, 440, 46);
    this.confirmDetail = createLabel(
      this.modal,
      'ConfirmDetail',
      '将删除本机设置和已保存数据，此操作无法撤销。',
      18,
      TEXT,
      420,
      54,
      true,
    );
    this.confirmButton = createButton(
      this.modal,
      'ConfirmClearButton',
      '确认清除',
      actions.onConfirmClear,
      170,
      50,
      18,
    );
    this.cancelButton = createButton(
      this.modal,
      'CancelClearButton',
      '取消',
      actions.onCancelClear,
      150,
      50,
      18,
    );
    this.overlay.active = false;
    this.resize(640, 1136);
  }

  render(state: AppSettingsState): void {
    this.soundRow.button.label.string = state.soundEnabled ? '开启' : '关闭';
    this.flipRow.button.label.string = state.boardFlipped ? '黑方在下' : '红方在下';
    this.difficultyRow.button.label.string =
      `${AI_DIFFICULTY_LABELS[state.aiDifficulty]} · ${state.aiDifficulty}/5`;
    this.overlay.active = state.clearConfirmationPending;
  }

  resize(width: number, height: number): void {
    this.viewportWidth = Math.max(320, width);
    this.viewportHeight = Math.max(480, height);
    ensureTransform(this.node, this.viewportWidth, this.viewportHeight);
    const top = this.viewportHeight / 2;
    const rowWidth = Math.min(540, this.viewportWidth - 48);

    this.backButton.node.setPosition(-this.viewportWidth / 2 + 76, top - 42, 0);
    this.title.node.setPosition(0, top - 76, 0);
    this.subtitle.node.setPosition(0, top - 118, 0);

    const rows = [this.soundRow, this.flipRow, this.difficultyRow, this.clearRow];
    const startY = top - 220;
    for (let index = 0; index < rows.length; index += 1) {
      const row = rows[index];
      ensureTransform(row.node, rowWidth, 102);
      row.node.setPosition(0, startY - index * 122, 0);
      drawPanel(row.graphics, rowWidth, 102, 18, PANEL_DARK);
      row.title.node.setPosition(-rowWidth / 2 + 132, 18, 0);
      row.detail.node.setPosition(-rowWidth / 2 + 164, -19, 0);
      row.button.node.setPosition(rowWidth / 2 - 112, 0, 0);
    }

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

    const modalWidth = Math.min(500, this.viewportWidth - 40);
    const modalHeight = 300;
    ensureTransform(this.modal, modalWidth, modalHeight);
    drawPanel(this.modalGraphics, modalWidth, modalHeight, 24, PANEL_DARK, GOLD);
    this.confirmTitle.node.setPosition(0, 92, 0);
    this.confirmDetail.node.setPosition(0, 24, 0);
    this.confirmButton.node.setPosition(-94, -88, 0);
    this.cancelButton.node.setPosition(94, -88, 0);
  }

  private createRow(
    name: string,
    title: string,
    detail: string,
    action: () => void,
  ): SettingsRow {
    const node = createNode(this.node, `${name}Row`, 540, 102);
    const graphics = node.addComponent(Graphics);
    const titleLabel = createLabel(node, 'Title', title, 22, TEXT, 300, 30);
    const detailLabel = createLabel(node, 'Detail', detail, 14, MUTED, 360, 24);
    const button = createButton(node, `${name}Button`, '', action, 170, 46, 17);
    return { node, graphics, title: titleLabel, detail: detailLabel, button };
  }
}
