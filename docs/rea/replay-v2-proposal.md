# Replay v2 start-position proposal

Status: proposal pending architecture approval. No frozen interface or runtime code is changed by this document.

## Observed gap

`SaveGame` version 1 stores the final `position` and the ordered `moves`, but it does not store the position from which those moves began. `FakeReplay.load()` currently starts every timeline from `engine.initial()` and falls back to a one-frame timeline when replay reaches a different final FEN. This loses the timeline for endgame or imported records that start from a non-standard position. A downstream timeline model can then observe `frames.length` inconsistent with the recording's move count.

The v1 shape was sufficient for P2's standard-initial smoke game, but it is not sufficient for the endgame and imported-replay capabilities advertised for the product. Reconstructing the start by reversing moves is not generally safe because captures and piece identity history are not fully represented.

## Recommended v2 shape

Persist a canonical start FEN in each new recording. `Position.fen` already carries board layout, side to move, ply, and clocks, so a FEN avoids duplicating a full mutable `Position` object.

```ts
interface SaveGameV2 {
  version: 2;
  id: string;
  mode: 'pve' | 'endgame' | 'replay';
  level?: number;
  startFen: string;
  position: Position; // final/current position, retained for v1 continuity
  moves: Move[];
  elapsedMs: number;
  createdAt: number;
}
```

The later accepted public type should be a discriminated union (`SaveGameV1 | SaveGameV2`) or an equivalent versioned reader result. The exact public typing change requires architecture approval because the current `SaveGame.version: 1` and `Replay.load(rec: SaveGame)` signatures are frozen.

## Replay behavior

- New snapshots write `version: 2` and `startFen = fen of the session's initial position`.
- Replay validates `startFen` with the rule engine, then applies `moves` from that position.
- On successful replay, the first frame is the start position, and `frames.length === moves.length + 1`.
- If start FEN, move legality, or final-position equality fails, return an explicit replay error/incomplete-timeline result. Do not silently substitute the standard initial position or a one-frame timeline.
- A record with no moves remains valid: one frame containing `startFen`, which must equal `position`.

## Compatibility strategy

| Producer | Reader | Behavior |
|---|---|---|
| v1 | updated reader | Treat as standard-initial only. Verify by replaying from `INITIAL_FEN`; accept only when the result equals `position`. |
| v2 | updated reader | Replay from persisted `startFen` for all modes. |
| v1 endgame/replay with non-initial start | updated reader | Cannot be auto-repaired. Mark the timeline incomplete while retaining the final position; offer a clear UI message. |
| v2 | old v1 reader | Reject with an explicit unsupported-version error. Never strip fields and pretend it is v1. |

Migration should remain centralized in B8:

1. Keep reading legacy envelope and SaveGame versions in the existing migration path.
2. Normalize v0/v1 records as standard-initial v1 candidates first.
3. Promote a candidate to v2 with `startFen = INITIAL_FEN` only if replaying its moves from the standard initial position exactly reproduces `position`.
4. If verification fails, retain the record as an explicitly incomplete legacy record; do not invent a start position.
5. Write v2 for all new saves. Do not rewrite accepted old records until a save is updated or an explicit migration succeeds.

## Required acceptance tests before implementation

1. A new endgame snapshot persists `startFen`, and save/load round-trip preserves it.
2. Replaying a non-initial endgame produces `moves.length + 1` frames and the correct first frame.
3. An imported record with a non-initial FEN and no moves produces one correct start/final frame.
4. A normal v1 standard-initial save still loads and replays.
5. A v1 non-initial record produces an explicit incomplete/unsupported outcome, not a misleading one-frame success.
6. Unknown future versions are rejected with a clear unsupported-version diagnostic.
7. B8's 20-slot capacity, migration, persistence, and rollback tests continue to pass.

## Decision requested

Approve the `startFen` v2 representation, the v1 standard-initial compatibility rule, and the explicit-incomplete treatment for legacy non-initial records. Approval is required before changing `SaveGame`, `SaveStore`, or `Replay`; this proposal deliberately leaves all interfaces and code untouched.
