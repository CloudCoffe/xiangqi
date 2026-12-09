/**
 * Minimal in-memory Cocos UI surface for deterministic frontend runtime tests.
 * It implements only the declarations used by the F1-F3 runtime modules.
 */

export class Vec2 {
  constructor(public x = 0, public y = 0) {}
}

export class Vec3 {
  constructor(public x = 0, public y = 0, public z = 0) {}

  set(x: number, y = this.y, z = this.z): void {
    this.x = x;
    this.y = y;
    this.z = z;
  }
}

export class Color {
  constructor(
    public r = 0,
    public g = 0,
    public b = 0,
    public a = 255,
  ) {}
}

export class Component {
  node!: Node;
  enabled = true;
}

export class UITransform extends Component {
  width = 0;
  height = 0;

  setContentSize(width: number, height: number): void {
    this.width = width;
    this.height = height;
  }

  setAnchorPoint(): void {}

  convertToNodeSpaceAR(point: Vec3): Vec3 {
    return new Vec3(point.x, point.y, point.z);
  }
}

export class Graphics extends Component {
  static clearCalls = 0;
  static fillCalls = 0;
  static strokeCalls = 0;

  fillColor = new Color();
  strokeColor = new Color();
  lineWidth = 0;

  static resetStats(): void {
    Graphics.clearCalls = 0;
    Graphics.fillCalls = 0;
    Graphics.strokeCalls = 0;
  }

  clear(): void {
    Graphics.clearCalls += 1;
  }

  moveTo(): void {}
  lineTo(): void {}
  circle(): void {}
  rect(): void {}

  roundRect(): void {}

  close(): void {}

  fill(): void {
    Graphics.fillCalls += 1;
  }

  stroke(): void {
    Graphics.strokeCalls += 1;
  }
}

export class Label extends Component {
  static stringSets = 0;

  private stringValue = '';

  get string(): string {
    return this.stringValue;
  }

  set string(value: string) {
    Label.stringSets += 1;
    this.stringValue = value;
  }

  fontSize = 0;
  lineHeight = 0;
  fontFamily = '';
  color = new Color();
  enableWrapText = false;

  static resetStats(): void {
    Label.stringSets = 0;
  }
}

export class UIOpacity extends Component {
  opacity = 255;
}

export interface Tween<T> {
  to(duration: number, props: Record<string, unknown>): Tween<T>;
  call(callback: () => void): Tween<T>;
  start(): Tween<T>;
}

export function tween<T extends object>(target: T): Tween<T> {
  const api: Tween<T> = {
    to(_duration, props) {
      Object.assign(target, props);
      return api;
    },
    call(callback) {
      callback();
      return api;
    },
    start() {
      return api;
    },
  };
  return api;
}

export interface EventTouch {
  getUILocation(): Vec2;
}

export class Node {
  static EventType = {
    TOUCH_START: 'touch-start',
    TOUCH_END: 'touch-end',
    TOUCH_CANCEL: 'touch-cancel',
  } as const;

  static created = 0;

  name: string;
  parent: Node | null = null;
  layer = 0;
  active = true;
  angle = 0;
  readonly position = new Vec3();
  readonly scale = new Vec3(1, 1, 1);
  readonly children: Node[] = [];
  private readonly components: Component[] = [];
  private readonly listeners = new Map<string, Array<(...args: unknown[]) => void>>();

  constructor(name = '') {
    this.name = name;
    Node.created += 1;
  }

  static resetStats(): void {
    Node.created = 0;
  }

  setPosition(x: number, y: number, z = 0): void {
    this.position.set(x, y, z);
  }

  setScale(x: number, y: number, z = 1): void {
    this.scale.set(x, y, z);
  }

  addChild(child: Node): void {
    child.parent = this;
    this.children.push(child);
  }

  removeAllChildren(): void {
    for (const child of this.children) {
      child.destroy();
    }
    this.children.length = 0;
  }

  removeFromParent(): void {
    if (this.parent !== null) {
      this.parent.children.splice(this.parent.children.indexOf(this), 1);
      this.parent = null;
    }
  }

  destroy(): void {
    this.active = false;
    this.removeFromParent();
  }

  addComponent<T extends Component>(type: new (...args: never[]) => T): T {
    const component = new type();
    component.node = this;
    this.components.push(component);
    return component;
  }

  getComponent<T extends Component>(type: new (...args: never[]) => T): T | null {
    for (const component of this.components) {
      if (component instanceof type) {
        return component as T;
      }
    }
    return null;
  }

  on(type: string, callback: (...args: unknown[]) => void): void {
    const listeners = this.listeners.get(type) ?? [];
    listeners.push(callback);
    this.listeners.set(type, listeners);
  }

  emit(type: string, ...args: unknown[]): void {
    for (const callback of this.listeners.get(type) ?? []) {
      callback(...args);
    }
  }
}

export const Layers = {
  Enum: {
    UI_2D: 1,
  },
} as const;

export const ResolutionPolicy = {
  FIXED_WIDTH: 1,
} as const;

let visibleWidth = 640;
let visibleHeight = 1136;

export function setFakeVisibleSize(width: number, height: number): void {
  visibleWidth = width;
  visibleHeight = height;
}

export const view = {
  getVisibleSize(): { width: number; height: number } {
    return { width: visibleWidth, height: visibleHeight };
  },
  setDesignResolutionSize(): void {},
};

export const _decorator = {
  ccclass: () => (target: object): object => target,
};

export function resetFakeCocosStats(): void {
  Node.resetStats();
  Graphics.resetStats();
  Label.resetStats();
  setFakeVisibleSize(640, 1136);
}
