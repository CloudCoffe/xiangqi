/**
 * Minimal Cocos Creator 3.8 UI surface used by this client.
 *
 * Creator supplies the authoritative `cc` declaration while the project is
 * open. This shim keeps repository typechecking self-contained on CI and on
 * machines without the editor installed, matching the P1 tsconfig goal.
 */
declare module 'cc' {
  export interface Size {
    width: number;
    height: number;
  }

  export class Vec2 {
    x: number;
    y: number;
    constructor(x?: number, y?: number);
  }

  export class Vec3 {
    x: number;
    y: number;
    z: number;
    constructor(x?: number, y?: number, z?: number);
  }

  export class Color {
    r: number;
    g: number;
    b: number;
    a: number;
    constructor(r?: number, g?: number, b?: number, a?: number);
  }

  export class Node {
    static EventType: {
      readonly TOUCH_START: string;
      readonly TOUCH_END: string;
      readonly TOUCH_CANCEL: string;
    };
    name: string;
    parent: Node | null;
    layer: number;
    active: boolean;
    angle: number;
    readonly position: Vec3;
    readonly scale: Vec3;
    constructor(name?: string);
    setPosition(x: number, y: number, z?: number): void;
    setScale(x: number, y: number, z?: number): void;
    addChild(child: Node): void;
    removeAllChildren(): void;
    removeFromParent(): void;
    destroy(): void;
    addComponent<T extends Component>(type: new (...args: never[]) => T): T;
    getComponent<T extends Component>(type: new (...args: never[]) => T): T | null;
    on(type: string, callback: (...args: unknown[]) => void, target?: unknown): void;
  }

  export class Component {
    node: Node;
    enabled: boolean;
  }

  export class UITransform extends Component {
    width: number;
    height: number;
    setContentSize(width: number, height: number): void;
    setAnchorPoint(x: number, y: number): void;
    convertToNodeSpaceAR(point: Vec3): Vec3;
  }

  export class Graphics extends Component {
    fillColor: Color;
    strokeColor: Color;
    lineWidth: number;
    clear(): void;
    moveTo(x: number, y: number): void;
    lineTo(x: number, y: number): void;
    circle(x: number, y: number, radius: number): void;
    rect(x: number, y: number, width: number, height: number): void;
    roundRect(x: number, y: number, width: number, height: number, radius: number): void;
    close(): void;
    fill(): void;
    stroke(): void;
  }

  export class Label extends Component {
    string: string;
    fontSize: number;
    lineHeight: number;
    fontFamily: string;
    color: Color;
    enableWrapText: boolean;
  }

  export class UIOpacity extends Component {
    opacity: number;
  }

  export interface Tween<T> {
    to(duration: number, props: Record<string, unknown>): Tween<T>;
    call(callback: () => void): Tween<T>;
    start(): Tween<T>;
  }

  export function tween<T extends object>(target: T): Tween<T>;

  export interface EventTouch {
    getUILocation(): Vec2;
  }

  export interface View {
    getVisibleSize(): Size;
    setDesignResolutionSize(width: number, height: number, policy: number): void;
  }

  export const view: View;
  export const ResolutionPolicy: {
    readonly FIXED_WIDTH: number;
  };

  export const _decorator: {
    ccclass(name: string): ClassDecorator;
  };

  export interface LocalStorage {
    readonly length: number;
    getItem(key: string): string | null;
    setItem(key: string, value: string): void;
    removeItem(key: string): void;
    key(index: number): string | null;
  }

  export const sys: {
    readonly localStorage: LocalStorage;
  };

  export const Layers: {
    Enum: {
      readonly UI_2D: number;
    };
  };
}
