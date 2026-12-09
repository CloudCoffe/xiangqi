/**
 * Thin Boot scene entrypoint. The scene owns only Canvas/Camera; this
 * component mounts the TypeScript-built M1 UI and keeps it responsive.
 */
import { Component, _decorator, view } from 'cc';
import { GameShell } from '../ui/GameShell';
import { UpdateCadence } from '../ui/perf/UpdateCadence';

const { ccclass } = _decorator;

@ccclass('XiangqiBoot')
export class XiangqiBoot extends Component {
  private shell: GameShell | null = null;
  private lastWidth = 0;
  private lastHeight = 0;
  private readonly updateCadence = new UpdateCadence();

  onLoad(): void {
    this.shell = new GameShell(this.node);
    this.rememberViewport();
  }

  onDestroy(): void {
    this.shell?.dispose();
    this.shell = null;
  }

  update(deltaTime: number): void {
    // The HUD displays whole seconds and the design resolution changes rarely.
    // Polling at 4 Hz avoids Date.now() and visible-size work on every frame.
    if (!this.updateCadence.advance(deltaTime)) {
      return;
    }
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