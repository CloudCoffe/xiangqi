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

## Android channel and packaging preparation (F8)

F8 keeps the Android channel inputs separate from the P3 version-injection
implementation. `client/config/android-channels.json` defines `dev` and
`release`; both keep the approved P3 package name and receive the exact same
`versionName`, `versionCode` and `buildId`. The default `dev` output remains
`client/build/android`; `release` uses `client/build/android-release` so two
channel builds cannot overwrite each other.

Select a channel with either form:

```sh
XQ_ANDROID_CHANNEL=release npm run build:android
npm run build:android -- --channel release
```

Channel selection is Android-only. Web builds do not read
`XQ_ANDROID_CHANNEL` and passing `--channel` to a web build is an error. The
Android `build-version.json` records the selected channel after a real Creator
build; it is not written by the validation-only commands.

```sh
npm run android:config:validate
npm run android:config:validate -- --channel release
npm run android:creator:check
```

The first two commands validate channel/version/profile-scaffold consistency
without producing an artifact. `android:creator:check` is the acceptance gate:
it currently exits non-zero because the Creator-generated inputs below are
absent. That failure is expected preparation evidence, not an APK build.

`client/config/android-build-profile.scaffold.json` documents the profile and
native-template handoff. It is not an exported Creator profile and must not be
treated as one. Validation checks the default profile location; a real build
applies an exported profile only when `XQ_ANDROID_BUILD_PROFILE` is set, and
P3 keeps platform, output, package and version fields authoritative. The missing
generated inputs are:

- the Cocos Creator 3.8.8 Android build profile exported from the Build panel
  (default location `profiles/v2/packages/builder.json`, override with
  `XQ_ANDROID_BUILD_PROFILE`);
- Creator-generated `native/engine/common` and `native/engine/android`
  template directories;
- the generated Gradle project files `proj/gradle.properties`,
  `proj/app/build.gradle` and `proj/app/src/main/AndroidManifest.xml` under
  the selected channel output directory;
- the local Android SDK, NDK, JDK/Gradle environment and release signing
  configuration supplied outside source control.

Until those inputs exist and pass `android:creator:check`, installation,
launch, crash-free startup and on-device displayed-version acceptance remain
pending. The web-only fallback is never an Android export.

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
