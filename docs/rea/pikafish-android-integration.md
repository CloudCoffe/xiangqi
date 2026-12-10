# Android Pikafish integration

## Observed source artifacts

- Original APK: `com.tencent.qqgame.xq_404060022.apk`
- APK SHA-256: `f1f86c38d3a34e1fe5c7c2d2f8939eb2284c873e3bcfe615e43b3d00a80682c0`
- Native library: `lib/arm64-v8a/libpikafishso.so`
- Native-library SHA-256: `ea66f107960e6938b67c3b1c7aad1b90e7532604c6fa8d252360ef174907d8bb`
- NNUE: `assets/pikafish.nnue`, 34,345,726 bytes
- NNUE SHA-256: `8297824aa52668c2a0101422f4e92a134a590373773cc4ecab444fc42cafbb19`

REA inventory Evidence: `ev_ea854c00b55e116e6fb618a363e693ceb4d00889016dde013a9a02db0f1c0a79`.
Native dependency Evidence: `ev_2b8e9140173cafd3af24d3ab526597da7b4c07aa7ecad20b057b441ddac2a3fb`.
Native export Evidence: `ev_82808f4539cd3b87e90d574b3ef0ddb084350fdd3d1c077a21b142322a7eddac`.

The ARM64 library depends only on Android system libraries (`libandroid`,
`liblog`, `libm`, `libdl`, `libc`). Its exported JNI entry points are
`startEngine`, `stopEngine`, `engineRun`, `getReply`, and `stringFromJNI` on
`com.pikafish.androidso.PikafishUtils`.

## Integration

- Java facade: `client/native/engine/android/app/src/com/pikafish/androidso/PikafishUtils.java`
- NNUE copied atomically from APK assets to app files and passed through the
  existing UCI `EvalFile` option.
- TypeScript adapter: `client/assets/scripts/ai/android-pikafish.ts`.
- `SimpleAi`/`PikafishEngine` remain the only AI authority. Missing JNI,
  non-Android hosts, malformed engine output, and ARM64-only ABI mismatch fall
  back to the existing bounded local search.

## Residual licensing and distribution boundary

The ARM64 binary and NNUE above are shipped-artifact observations used to
reproduce behavior for the owner's private build. Pikafish is derived from
GPLv3 software; the upstream source and corresponding build recipe were not
available during this integration because both configured GitHub endpoints
reset the connection. Do not publish this provisional APK as a clean public
release until the exact source revision, build configuration, GPLv3 license,
and network provenance are vendored or an accurate written source offer is in
place.
