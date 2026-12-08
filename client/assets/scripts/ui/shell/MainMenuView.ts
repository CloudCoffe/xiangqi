/** F4 main menu with three explicit mode entries and a settings entry. */
import { Graphics, Node } from 'cc';
import {
  BUTTON,
  BUTTON_LOCKED,
  GOLD,
  MUTED,
  TEXT,
  createButton,
  createLabel,
  createNode,
  drawPanel,
  ensureTransform,
  type RuntimeButton,
} from './RuntimeUi';
import {
  AI_DIFFICULTY_LABELS,
  type AppSettingsState,
} from './AppSettingsModel';
import {
  GAME_MODE_ENTRIES,
  type GameModeEntry,
  type GameModeId,
} from './FrontendAppModel';

interface ModeCard {
  entry: GameModeEntry;
  readonly node: Node;
  readonly graphics: Graphics;
  readonly title: ReturnType<typeof createLabel>;
  readonly status: ReturnType<typeof createLabel>;
}

export class MainMenuView {
  readonly node: Node;
  private readonly brand: ReturnType<typeof createLabel>;
  private readonly seal: ReturnType<typeof createLabel>;
  private readonly subtitle: ReturnType<typeof createLabel>;
  private readonly settingsSummary: ReturnType<typeof createLabel>;
  private readonly cards: readonly ModeCard[];
  private readonly settingsButton: RuntimeButton;
  private viewportWidth = 640;
  private viewportHeight = 1136;

  constructor(
    parent: Node,
    onModeSelected: (mode: GameModeId) => void,
    onOpenSettings: () => void,
  ) {
    this.node = createNode(parent, 'F4MainMenu', 640, 1136);
    this.brand = createLabel(this.node, 'Brand', '象棋', 64, TEXT, 560, 80);
    this.seal = createLabel(this.node, 'Seal', '单机版', 18, GOLD, 160, 30);
    this.subtitle = createLabel(
      this.node,
      'Subtitle',
      '选择玩法 · 所有进度默认保存在本机',
      17,
      MUTED,
      560,
      28,
    );
    this.settingsSummary = createLabel(this.node, 'SettingsSummary', '', 16, MUTED, 560, 28);

    this.cards = GAME_MODE_ENTRIES.map((entry) => {
      const cardNode = createNode(this.node, `Mode_${entry.id}`, 540, 104);
      const graphics = cardNode.addComponent(Graphics);
      const title = createLabel(cardNode, 'Title', entry.title, 27, TEXT, 430, 34);
      const status = createLabel(cardNode, 'Status', '', 15, MUTED, 500, 24);
      const card: ModeCard = { entry, node: cardNode, graphics, title, status };
      cardNode.on(Node.EventType.TOUCH_END, () => {
        if (card.entry.available) {
          onModeSelected(entry.id);
        }
      });
      return card;
    });

    this.settingsButton = createButton(this.node, 'SettingsButton', '设置', onOpenSettings, 220, 52, 20);
    this.resize(640, 1136);
  }

  render(entries: readonly GameModeEntry[], settings: AppSettingsState): void {
    for (const card of this.cards) {
      const nextEntry = entries.find((entry) => entry.id === card.entry.id);
      if (nextEntry !== undefined) {
        card.entry = nextEntry;
      }
      const available = card.entry.available;
      drawPanel(
        card.graphics,
        540,
        104,
        20,
        available ? BUTTON : BUTTON_LOCKED,
        available ? GOLD : MUTED,
      );
      card.status.string = available
        ? card.entry.description
        : `暂不可用 · ${card.entry.dependency ?? '当前依赖不满足'}`;
      card.status.color = available ? TEXT : MUTED;
    }
    const sound = settings.soundEnabled ? '音效开' : '音效关';
    const orientation = settings.boardFlipped ? '黑方在下' : '红方在下';
    this.settingsSummary.string =
      `当前设置 · ${AI_DIFFICULTY_LABELS[settings.aiDifficulty]}难度 · ${sound} · ${orientation}`;
  }

  resize(width: number, height: number): void {
    this.viewportWidth = Math.max(320, width);
    this.viewportHeight = Math.max(480, height);
    ensureTransform(this.node, this.viewportWidth, this.viewportHeight);
    const top = this.viewportHeight / 2;
    const cardWidth = Math.min(540, this.viewportWidth - 48);

    this.brand.node.setPosition(0, top - 128, 0);
    this.seal.node.setPosition(0, top - 190, 0);
    this.subtitle.node.setPosition(0, top - 232, 0);
    this.settingsSummary.node.setPosition(0, top - 266, 0);

    const startY = top - 380;
    for (let index = 0; index < this.cards.length; index += 1) {
      const card = this.cards[index];
      ensureTransform(card.node, cardWidth, 104);
      card.node.setPosition(0, startY - index * 132, 0);
      drawPanel(
        card.graphics,
        cardWidth,
        104,
        20,
        card.entry.available ? BUTTON : BUTTON_LOCKED,
        card.entry.available ? GOLD : MUTED,
      );
      card.title.node.setPosition(0, 18, 0);
      card.status.node.setPosition(0, -22, 0);
    }

    this.settingsButton.node.setPosition(0, -this.viewportHeight / 2 + 78, 0);
  }
}
