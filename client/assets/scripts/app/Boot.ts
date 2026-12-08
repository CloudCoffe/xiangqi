/**
 * Thin Boot scene entrypoint. The scene owns only Canvas/Camera; this
 * component mounts the TypeScript-built M1 UI and keeps it responsive.
 */
import { Component, _decorator, view } from 'cc';
import { EndgameShell } from '../ui/EndgameShell';

const { ccclass } = _decorator;

@ccclass('XiangqiBoot')
export class XiangqiBoot extends Component {
  private shell: EndgameShell | null = null;
  private lastWidth = 0;
  private lastHeight = 0;

  onLoad(): void {
    this.shell = new EndgameShell(this.node);
    this.rememberViewport();
  }

  onDestroy(): void {
    this.shell?.dispose();
    this.shell = null;
  }

  update(): void {
    this.shell?.tick();
    const size = view.getVisibleSize();
    if (size.width !== this.lastWidth || size.height !== this.lastHeight) {
      this.rememberViewport();
      this.shell?.resize();
    }
  }

  private rememberViewport(): void {
    const size = view.getVisibleSize();
    this.lastWidth = size.width;
    this.lastHeight = size.height;
  }
}