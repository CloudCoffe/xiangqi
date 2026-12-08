# xiangqi client (Cocos Creator 3.8.8)

Scaffolded by task P1. The project currently contains a single empty 2D scene
(`assets/scenes/Boot.scene`: Canvas + UI camera, no board rendering).

## Opening the project

1. Cocos Dashboard -> Project -> Add -> select this `client/` folder.
2. Open with Cocos Creator **3.8.8**. On first open the editor generates
   `temp/`, `library/`, `local/` and `profiles/` (all git-ignored) and
   `Boot.scene` should open with zero errors.

## Build version injection

The root `package.json` version is the single source for the default version.
For CI or release candidates, `scripts/build-cocos.mjs` accepts:

| Variable | Meaning | Default |
| --- | --- | --- |
| `XQ_VERSION_NAME` | SemVer name injected into both targets | root `package.json` version |
| `XQ_VERSION_CODE` | Positive Android version code | derived as `major * 1,000,000 + minor * 1,000 + patch` |
| `XQ_BUILD_SHA` | Commit identifier embedded in `buildId` | `GITHUB_SHA`, `CI_COMMIT_SHA`, or local `git rev-parse HEAD` |

The build config is generated fresh for each build under
`client/build/.build-config-<target>.json`; the emitted artifact receives a
deterministic `build-version.json` containing the version name, version code,
build id and commit. No timestamp is injected. `npm run version:print` shows
the exact resolved values without building.

## Builds

Cocos Creator is required for the real build commands. Set
`COCOS_CREATOR_PATH` to the Cocos Creator 3.8.8 executable if auto-discovery
does not find it (`npm run creator:find` prints the searched locations).

```sh
npm ci
npm run build:web
npm run build:android
```

- `npm run build:web` builds `web-mobile` with the Cocos Creator 3.8.8 CLI and
  writes to the git-ignored `client/build/web-mobile/` directory.
- `npm run build:android` builds the Android target with the injected
  `versionName` and `versionCode` and writes to the git-ignored
  `client/build/android/` directory.
- Both commands are strict: if Creator is unavailable, they print a clear
  diagnostic and exit non-zero without producing an artifact.
- `npm run build:web:fallback` is the only fallback path. It writes an
  explicitly labelled **non-production** placeholder and must not be used to
  claim a web-mobile or Android build. Android has no fallback.

The exact native APK/installable output still depends on the local Cocos
Creator, Android SDK/NDK and Gradle environment and is intentionally not
claimed by the CI skeleton.

## Pull-request gates

`.github/workflows/pr-gates.yml` runs `npm ci`, `npm run lint`,
`npm run typecheck` and `npm test` on every pull request. The repository's
branch protection should require the `pr-gates / lint-typecheck-test` check.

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
`tests/` directory belongs to the backend). Build-harness tests live in
`scripts/tests` and are included by `npm test`.
