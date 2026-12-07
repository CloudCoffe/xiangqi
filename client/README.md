# xiangqi client (Cocos Creator 3.8.8)

Scaffolded by task P1. The project currently contains a single empty 2D scene
(`assets/scenes/Boot.scene`: Canvas + UI camera, no board rendering).

## Opening the project

1. Cocos Dashboard -> Project -> Add -> select this `client/` folder.
2. Open with Cocos Creator **3.8.8**. On first open the editor generates
   `temp/`, `library/`, `local/` and `profiles/` (all git-ignored) and
   `Boot.scene` should open with zero errors.

## Builds

Creator output goes to `build/web-mobile` (git-ignored).

From the repository root:

```sh
npm install
npm run build:web
```

`npm run build:web` uses the local Cocos Creator 3.8.8 CLI when it can find
one (`node scripts/find-creator.mjs` shows what was detected). On machines
without Creator it emits a dependency-free placeholder page at
`client/build/web-mobile/index.html` and prints a warning; pass `-- --strict`
to make that case fail instead.

## Layout / ownership

```
assets/scenes     frontend (P1: Boot.scene)
assets/prefabs    frontend
assets/res        frontend
assets/scripts/ui frontend (ui-board / ui-shell)
assets/scripts/app frontend (app-boot)
assets/scripts/{core,ai,data}  backend owned - not created by P1
```

Unit tests for the frontend live in `client/tests` (the repository-root
`tests/` directory belongs to the backend).
