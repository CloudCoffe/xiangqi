# B7 fixture legal-review residual

- Residual ID: LR-B7-001
- Status: open (legal review required)
- Date: 2026-12-08
- Subject: `tests/fixtures/b7-real-games.ts`

## Boundary

The fixture is **test-only**. It is referenced by `tests/b7-real-games.ts` and is
not imported by any `client/` source, build script, or distributed artifact.

## Source and license observation

- Source: `https://github.com/chasoft/community-xiangqi-games-database`
- Source commit: `31c663f575c357bf96e878e2b8af0cd7b83f4906`
- The GitHub API reports `license: null`; the repository therefore has no
  declared license in the metadata observed for this fixture.
- The source records were copied into the test fixture and independently
  transcribed for the B7 oracle; this does not grant redistribution rights.

## Required follow-up

Before any public distribution or redistribution, replace the fixture with a
game-record source that has an explicit compatible license, or obtain written
legal approval. Until then, keep the fixture out of client builds and release
artifacts. This residual does not change the frozen P2 interfaces.
