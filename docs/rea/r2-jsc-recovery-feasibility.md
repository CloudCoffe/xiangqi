# R2: `.jsc` recovery feasibility

## Decision

R2 follows the documented failure branch: **no readable source was recovered**.
The shipped Cocos decrypt path is confirmed, but neither a static key source nor
decrypted plaintext was obtained. This is a feasibility conclusion, not a claim
that the scripts are unreadable under instrumentation.

## Input and evidence

- APK: `D:\workspace\xiangqi\apk\com.tencent.qqgame.xq_404060022.apk`
- APK SHA-256: `f1f86c38d3a34e1fe5c7c2d2f8939eb2284c873e3bcfe615e43b3d00a80682c0`
- APK inventory Evidence: `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0`
- `libcocos.so` SHA-256: `6a9fb4bce3cf3350b1254b409b956b50a965ba2f7a921cce3240a761bdda7df3`
- `libcocos.so` hardening Evidence: `ev_14e0592ce11138d4b9e75a41ea8f88469d0b0d15f5cf2367b77789e7024ba7b4`
- Reproducible collector: `tools/rea/analyze_jsc_recovery.py`
- Collector output: `tools/rea/evidence/r2-jsc-analysis.json`

The collector reads the APK as a ZIP container without executing target code. It
records the script inventory, entropy, native marker offsets, and the matching
Cocos source wiring.

## Observations

### Scripts and settings

- `assets/src/settings.json`: 16,501 bytes, SHA-256
  `72f2f79d3422d857f08355d214ff11b7373265a5802a2833fa297d08bfa8fe69`.
- Cocos engine string: `3.8.8`; script package declaration:
  `../chunks/bundle.js`; `bundleItems` count: 68.
- The APK contains 54 `.jsc` entries. 53 of 54 have block/file entropy >= 7.5;
  all three selected targets are non-gzip and begin with high-entropy bytes.

Selected targets:

| Target | Bytes | SHA-256 | Entropy | Gzip magic |
|---|---:|---|---:|---|
| `assets/assets/scripts/index.jsc` | 2,907,920 | `9eadd80722b6a58e18c19b342c44b47f26f98c8be413423fbe709ea6e3290686` | 7.999943 | no |
| `assets/src/chunks/bundle.jsc` | 1,156 | `ae9dd9186bf4f6024cf88ad9639b4e3913a73797d416d8ff351af0be1a531361` | 7.841379 | no |
| `assets/src/system.bundle.jsc` | 3,140 | `ab5568282356706ac69e7fff5fc16319ff8f8da34448e6b26f420f3e822bf41a` | 7.946073 | no |

The corresponding REA observations are:

- `index.jsc`: `ev_24afd2e869ba6061820d98d6a34e3cbf4c1a97620dd4b702077dc13645f68216`
  and view `ev_775887e5f7fd55bb14577443f5ef25f65c593da24cad8318bd4582496e07dc81`.
- `bundle.jsc`: `ev_865851c75402301995baa12360b9289a406ef88b6cabcc20757939bc2b39e1b3`
  and view `ev_bda9d9c9b935014036b662d529788e3cc856f059675b3e880dd667edba5092ac`.
- `system.bundle.jsc`: `ev_5e13cb73b1a8283899c344ca838518f3997e054929ebfc9bd80a489bff0ea26f`
  and view `ev_502edaca3a6bc388010e9bd35a675b6cd933230c8fd0cd103d150eea9363beec`.

Entropy alone does not prove encryption; the native code path and the absence of
plaintext/gzip headers are the additional evidence.

### Confirmed native path

The shipped `libcocos.so` contains these exact ASCII markers:

| Marker | File offset |
|---|---:|
| `Can't decrypt code for %s` | 24,361,202 |
| `jsb_global_init.cpp` | 24,361,333 |
| `xxtea-v1` | 24,903,924 |
| `xxtea decrypt failed` | 24,903,956 |

The local Cocos source reference
`.orca-tmp/r2/jsb_global_init.cpp` has SHA-256
`cd0626b01e06c663a743e26fa21caa7b4f88dea663aa666313a4b2f59936da7d` and shows:

- line 52: `static ccstd::string xxteaKey;`
- line 54: `void jsb_set_xxtea_key(const ccstd::string &key)`
- line 122 and line 163: `xxtea_decrypt(fileData.getBytes(), ..., xxteaKey, ..., &dataLen)`
- line 131 and line 172: optional `ZipUtils::isGZipBuffer` / `inflateMemory`

This establishes the `.jsc` path as XXTEA decryption with an externally supplied
key, followed by optional gzip decompression. It is a source-reference match to
the shipped failure strings, not a claim that the key was recovered.

## Unknowns

- The actual XXTEA key value and its runtime supplier were not recovered.
- `jsb_set_xxtea_key` and `xxteaKey` do not occur as ASCII literals in the APK
  entries scanned by the collector; this is not proof that no code path exists.
- No readable source bytes were obtained; plaintext length and gzip state remain
  unknown.
- Dynamic instrumentation could not be attempted in this environment because no
  usable ADB client/device was configured.

## Fallback

1. On a controlled/rooted Android runtime, hook `jsb_set_xxtea_key` and
   `xxtea_decrypt`, capture the key and returned buffer, then inflate if the
   returned buffer has the gzip magic. Preserve the hook logs and output digests
   as a new evidence bundle.
2. If instrumentation remains unavailable, use black-box emulator interaction
   capture for UI flows and reimplement logic independently; do not describe
   that work as source recovery.

## Reproduce

```powershell
python tools/rea/analyze_jsc_recovery.py `
  --apk D:\workspace\xiangqi\apk\com.tencent.qqgame.xq_404060022.apk `
  --cocos-source .orca-tmp/r2/jsb_global_init.cpp `
  --output tools/rea/evidence/r2-jsc-analysis.json
```

R2 is closed on the failure branch. No P2 interface or architecture file was
changed.
