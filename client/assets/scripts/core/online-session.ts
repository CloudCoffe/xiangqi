/**
 * Placeholder xq-net implementation (P2).
 *
 * The frozen interface lives in ./types.ts. Online play is a phase-two
 * feature; this no-op keeps the signature wired without a transport. All
 * methods are synchronous except join(), matching the contract.
 */
import type { Move, OnlineSession } from './types';

/** Inert OnlineSession: joins/leaves locally and never transmits moves. */
export class NoopOnlineSession implements OnlineSession {
  private room: string | null = null;
  private handler: ((m: Move) => void) | null = null;

  async join(room: string): Promise<void> {
    this.room = room;
  }

  sendMove(_m: Move): void {
    // Offline placeholder: no transport to send through.
  }

  onRemoteMove(cb: (m: Move) => void): void {
    this.handler = cb;
  }

  leave(): void {
    this.room = null;
    this.handler = null;
  }

  /** Concrete-class helper for tests; not part of the frozen interface. */
  hasHandler(): boolean {
    return this.handler !== null;
  }
}