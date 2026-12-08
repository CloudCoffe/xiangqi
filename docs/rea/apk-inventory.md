# APK 静态盘点清单（R1）

> 基线：合并基线 `538c5ba`（main 已合并入 backend/m1）。
> 本文件由 `tools/rea/render_apk_inventory.py` 依据 `tools/rea/evidence/apk-inventory-summary.json` 生成；该摘要由 `tools/rea/summarize_apk_inventory.py` 从 REA 会话证据 `tools/rea/evidence/session-full.json` 派生。APK 仅只读访问，汇总脚本未读取 APK 字节（`apk_read_by_script=false`）。

标注约定：**观察** = REA Evidence 直接给出的字段；**推断（inferred）** = 由观察字段组合判断；**未知** = 证据未覆盖。

覆盖声明（观察）：本文覆盖全部 8 个 top-level 资源类别 —— `assets`、`res`、`META-INF`、`lib`、`<root>`、`kotlin`、`okhttp3`、`org`（ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0）。

## 0. 证据来源与角色

每条结论均在所在表行的 `证据` 列或句末括号内给出 REA Evidence ID。各 ID 的角色如下：

| Evidence ID | 操作 | 覆盖内容 |
| --- | --- | --- |
| ev_2bf8662ce7021519c87742b5e3a478324d1595112c3243e4ea9b470f784a0f32 | inspect_artifact | 制品文件识别（格式、字节数、SHA-256、根 artifact id） |
| ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 | inventory_artifact | ZIP 中央目录条目清单（路径、声明大小、压缩大小、ABI、DEX、各 top-level 子项） |
| ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 | inspect_android_package | 解包 manifest（包名/版本/SDK/权限/application）、组件、类与资源计数 |
| ev_76d04c2c84e49be7e52e203df235985a96033f36332f2545415bcc2f2ad8e94d | inspect_apk_signature | 签名方案、签名者证书、v1 文件、时间戳 |
| ev_554306b0c886cae423cf6e43090fc70c06d9fbd05047191efab6802f409d537e | inspect_analysis_view | 签名摘要视图（覆盖 1/1 完整） |
| ev_efd483886031787c64442f51ba4b2f3ae1b306d8c25b3fb63d2334e0fdbafbdb | inspect_analysis_view | 制品摘要视图（覆盖 14258/14258 完整） |

## 1. 制品标识（观察）

| 字段 | 值 | 证据 |
| --- | --- | --- |
| 制品 SHA-256 | f1f86c38d3a34e1fe5c7c2d2f8939eb2284c873e3bcfe615e43b3d00a80682c0 | ev_2bf8662ce7021519c87742b5e3a478324d1595112c3243e4ea9b470f784a0f32 |
| 报文字节数 | 198,465,378 | ev_2bf8662ce7021519c87742b5e3a478324d1595112c3243e4ea9b470f784a0f32 / ev_efd483886031787c64442f51ba4b2f3ae1b306d8c25b3fb63d2334e0fdbafbdb |
| 容器格式 | apk | ev_2bf8662ce7021519c87742b5e3a478324d1595112c3243e4ea9b470f784a0f32 |
| 根 artifact id | art_854dfe30bbe1c9cb86e501e54fd6a4a934b5619d847127f0a0b73311b7ac5796 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 中央目录条目数（不含根） | 5,172 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 路径唯一 | true | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 盘点覆盖 | container-entries / complete | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 / ev_efd483886031787c64442f51ba4b2f3ae1b306d8c25b3fb63d2334e0fdbafbdb |
| inventory manifest id | agm_96c44b53db3568d55cb8a811aac22b06c9445fea0524f8914b2c6e2661093ee6 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| inventory manifest 节点/边/出现数 | 3,913 / 5,172 / 5,173 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |

输入路径（观察，来自生成器）：`D:\workspace\xiangqi\apk\com.tencent.qqgame.xq_404060022.apk`（ev_2bf8662ce7021519c87742b5e3a478324d1595112c3243e4ea9b470f784a0f32）。

## 2. 包名与版本（观察）

| 字段 | 值 | 证据 |
| --- | --- | --- |
| 包名 package | com.tencent.qqgame.xq | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| versionCode | 404060022 | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| versionName | 4.4.6.2 | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| compileSdk | 34 | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| minSdk | 24 | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| targetSdk | 33 | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| manifest 解析状态 | parsed | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| DEX 类数量 class_count | 9,986 | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| 资源条数 resource_count | 5,172 | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| 签名验证状态 | not_performed | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |

解析引擎（观察）：`jadx-headless-mcp` v0.8.0，versionCode 字面值 404060022，engine source_revision `2b2a560e8035169f75e3c4f1695e773f9c0eebd0`（ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421）。

### application 节点（观察）

| 属性 | 值 | 证据 |
| --- | --- | --- |
| android:name | com.tencent.tpshell.TPShellApplication | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| android:label | @string/app_name | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| android:icon | @mipmap/ic_launcher | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| android:allowBackup | false | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| android:usesCleartextTraffic | true | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| android:networkSecurityConfig | @xml/network_security_config | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| android:appComponentFactory | androidx.core.app.CoreComponentFactory | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| android:extractNativeLibs（lib_name） | cocos | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |

## 3. ABI 与原生库（观察）

共 1 个 ABI：`arm64-v8a`（ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0）。

| 类别 | 路径/名称 | 库数 | 声明字节 | 压缩字节 / SHA-256 | 证据 |
| --- | --- | --- | --- | --- | --- |
| ABI | arm64-v8a | 19 | 60,844,288 | 23,907,975 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 原生库 arm64-v8a | lib/arm64-v8a/libcocos.so | 1 | 30,109,304 | 10,362,239 / sha=6a9fb4bce3cf3350b1254b409b956b50a965ba2f7a921cce3240a761bdda7df3 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 原生库 arm64-v8a | lib/arm64-v8a/libGVoice.so | 1 | 13,053,888 | 7,020,436 / sha=3631e047c1b691d3f1845cca456dc189f59ffcd09e059e5d5268d4d19dc201ee | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 原生库 arm64-v8a | lib/arm64-v8a/libMSDKCore.so | 1 | 5,097,808 | 1,659,344 / sha=02c1d501262b97772265966ba375a909f0cb90042b101f25c3cf97537766d35b | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 原生库 arm64-v8a | lib/arm64-v8a/libtersafe.so | 1 | 4,923,608 | 1,974,854 / sha=62b552eb6c616af4a17f2eb5f8b9c7b2bfce226a8ac91ed356de9f2af39289b0 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 原生库 arm64-v8a | lib/arm64-v8a/libgcloudcore.so | 1 | 1,493,792 | 503,792 / sha=ca89f4bcac31299a4fe9f768d649da5d84d2bd95849eccfbe05212cd1e6f1c14 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 原生库 arm64-v8a | lib/arm64-v8a/libtprt.so | 1 | 1,432,648 | 473,985 / sha=2a7024cda66b21393c55eae6d10b905534aa0b5024ee5ef22124c3dc7cc53fd7 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 原生库 arm64-v8a | lib/arm64-v8a/libTDataMaster.so | 1 | 799,440 | 311,005 / sha=1d7627f5ab21655c0996aa9de2802ba53c1caa1a8bb658efc5838f71bf04f697 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 原生库 arm64-v8a | lib/arm64-v8a/libpikafishso.so | 1 | 756,952 | 297,400 / sha=ea66f107960e6938b67c3b1c7aad1b90e7532604c6fa8d252360ef174907d8bb | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 原生库 arm64-v8a | lib/arm64-v8a/libHttpDnsPlugin.so | 1 | 706,720 | 238,503 / sha=915172ef924ea6d1967c14360dd15b1cf7e3a4af5c6308a1e1ee215a4cbeb0ee | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 原生库 arm64-v8a | lib/arm64-v8a/libtdmqimei.so | 1 | 477,936 | 213,515 / sha=56521fc956e1fd52c1263487d84c21b546bd39ab48ad8d4118ffb498d939a5d5 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 原生库 arm64-v8a | lib/arm64-v8a/libtgpalite.so | 1 | 409,472 | 186,037 / sha=f37f8396d1d338d5271d9c049a48d5ac2d7eaa034e185dffac2385ef4a19f420 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 原生库 arm64-v8a | lib/arm64-v8a/libgradishwrapper.so | 1 | 363,568 | 174,837 / sha=233995b2240f59737305f4cff936be20d9d27d444ead031cf8ac1d21bfdc7b83 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 原生库 arm64-v8a | lib/arm64-v8a/libturingga.so | 1 | 300,568 | 136,912 / sha=b95ae84ba7e0a7c41103a19fdc8726a6264a68566a6f6c33bb5e5cf45dc68a4b | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 原生库 arm64-v8a | lib/arm64-v8a/libyoga.so | 1 | 250,088 | 92,590 / sha=2530cb5503b2829dde67c8f0d1ffe562533510afd0fd068343d61aadb8455b6a | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 原生库 arm64-v8a | lib/arm64-v8a/libitophttpdns.so | 1 | 206,272 | 76,639 / sha=32e89c1a49a3d526adf199c91c96a859a2fdf77e522cdbcdc4fee4555cd618bc | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 原生库 arm64-v8a | lib/arm64-v8a/libhttpdns.so | 1 | 202,224 | 75,711 / sha=248b7f091025f533f73d6eab80f24e4221e8d39e26b452f92dc6e1d567d6ee1c | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 原生库 arm64-v8a | lib/arm64-v8a/libBugly.so | 1 | 199,200 | 80,010 / sha=bc66833579079dda96039e6fcfbb994ed59584b34d20f0b312e11e67815ba47c | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 原生库 arm64-v8a | lib/arm64-v8a/libxgVipSecurity.so | 1 | 51,120 | 24,963 / sha=3f87847b39821caaa49c92d1a8781f7cf39a86b62dc15bc4972c7138343fba81 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 原生库 arm64-v8a | lib/arm64-v8a/libMMANDKSignature.so | 1 | 9,680 | 5,203 / sha=36fc6e3de66c41be9a4ad61bd2e41157679be43be5ece7611721fbe4488e1316 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |

仅存在 `arm64-v8a` 一个 ABI（观察），即 64 位 ARM 单 ABI 打包（ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0）。

## 4. DEX 清单（观察）

共 3 个 DEX，声明总量 22,427,968 字节，压缩总量 9,199,854 字节（ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0）。

| 路径 | 声明字节 | 压缩字节 | SHA-256 | 证据 |
| --- | --- | --- | --- | --- |
| classes.dex | 8,390,780 | 3,501,535 | 022bb0d401b9ba8fe719c9dfd74c8d5e9fd30b87fa83440f462a8ca056e302eb | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| classes2.dex | 9,799,776 | 4,118,386 | a941fec492278c490f1890f9dd9f30bc8fd967efdf3ed131c022dd9637724b0b | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| classes3.dex | 4,237,412 | 1,579,933 | 1977d13b1fe96d1a8582c50976b06bc5a7a50c1dc295e3a33b0447aefbda1e2c | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |

## 5. 权限（观察）

`<uses-permission>` 共 36 条（ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421）。

| # | uses-permission | 备注 | 证据 |
| --- | --- | --- | --- |
| 1 | `android.permission.INTERNET` |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| 2 | `android.permission.ACCESS_NETWORK_STATE` |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| 3 | `android.permission.ACCESS_WIFI_STATE` |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| 4 | `com.asus.msa.SupplementaryDID.ACCESS` |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| 5 | `android.permission.CAMERA` |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| 6 | `android.hardware.camera` | 疑似 uses-feature 语义而非权限（推断（inferred）） | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| 7 | `android.hardware.camera.autofocus` | 疑似 uses-feature 语义而非权限（推断（inferred）） | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| 8 | `android.permission.REQUEST_INSTALL_PACKAGES` |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| 9 | `android.permission.QUERY_ALL_PACKAGES` |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| 10 | `android.permission.CHANGE_NETWORK_STATE` |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| 11 | `com.tencent.qqgame.xq.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION` |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| 12 | `com.android.vending.BILLING` |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| 13 | `android.permission.MODIFY_AUDIO_SETTINGS` |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| 14 | `android.permission.RECORD_AUDIO` |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| 15 | `android.permission.BLUETOOTH` |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| 16 | `android.permission.BLUETOOTH_ADMIN` |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| 17 | `android.permission.READ_MEDIA_IMAGES` |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| 18 | `android.permission.READ_MEDIA_VIDEO` |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| 19 | `android.permission.READ_MEDIA_AUDIO` |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| 20 | `com.tencent.qqgame.xq.permission.XGPUSH_RECEIVE` |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| 21 | `android.permission.SCHEDULE_EXACT_ALARM` |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| 22 | `android.permission.WAKE_LOCK` |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| 23 | `android.permission.POST_NOTIFICATIONS` |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| 24 | `com.huawei.android.launcher.permission.CHANGE_BADGE` |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| 25 | `com.vivo.notification.permission.BADGE_ICON` |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| 26 | `android.permission.VIBRATE` |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| 27 | `android.permission.RECEIVE_USER_PRESENT` |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| 28 | `android.permission.RESTART_PACKAGES` |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| 29 | `android.permission.GET_TASKS` |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| 30 | `com.meizu.flyme.permission.PUSH` |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| 31 | `com.meizu.flyme.push.permission.RECEIVE` |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| 32 | `com.tencent.qqgame.xq.push.permission.MESSAGE` |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| 33 | `com.meizu.c2dm.permission.RECEIVE` |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| 34 | `com.tencent.qqgame.xq.permission.C2D_MESSAGE` |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| 35 | `com.tencent.qqgame.xq.permission.PROCESS_PUSH_MSG` |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| 36 | `com.tencent.qqgame.xq.permission.PUSH_PROVIDER` |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |

> 注：清单中 2 条以 `android.hardware.` 开头的字符串出现在 uses-permission 列表中，但其语义应为硬件特性；归属为 **推断（inferred）**（ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421）。

`<permission>` 声明共 7 条，protectionLevel 均为 signature（观察，ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421）。

| # | declared permission | protectionLevel | 证据 |
| --- | --- | --- | --- |
| 1 | `com.tencent.qqgame.xq.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION` | signature | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| 2 | `com.tencent.qqgame.xq.permission.XGPUSH_RECEIVE` | signature | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| 3 | `com.tencent.qqgame.xq.push.permission.MESSAGE` | signature | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| 4 | `com.tencent.qqgame.xq.permission.C2D_MESSAGE` | signature | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| 5 | `com.tencent.qqgame.xq.permission.PROCESS_PUSH_MSG` | signature | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| 6 | `com.tencent.qqgame.xq.permission.PUSH_PROVIDER` | signature | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| 7 | `com.tencent.qqgame.xq.permission.PUSH_WRITE_PROVIDER` | signature | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |

`<uses-feature>` 计数：0（观察，ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421）。

## 6. 组件清单（观察）

四大组件合计 63 个：activity 30、activity-alias 1、service 11、receiver 8、provider 13（ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421）。

launcher activity：`com.tencent.gcloud.msdk.core.policy.MSDKPolicyActivity`；exported=true 组件数 20（观察，ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421）。

| kind | name | exported | exported_default | permission | process | authorities | actions | categories | 证据 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| activity | com.tencent.gcloud.msdk.core.policy.MSDKPolicyActivity | true | true |  |  |  | android.intent.action.MAIN | android.intent.category.LAUNCHER | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| activity | com.tencent.qqgame.xq.AppActivity | true | false |  |  |  |  |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| activity | com.tencent.qqgame.xq.JumpActivity | null/未声明 | false |  |  |  |  |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| activity | com.tencent.android.tpush.TpnsActivity | true | true |  |  |  | android.intent.action.VIEW | android.intent.category.BROWSABLE;android.intent.category.DEFAULT | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| activity | com.tencent.qqgame.xq.youzan.YouzanActivity | null/未声明 | false |  |  |  |  |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| activity | com.cocos.lib.CocosEditBoxActivity | null/未声明 | false |  |  |  |  |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| activity | com.tencent.qqgame.xq.VideoPlayerActivity | true | false |  |  |  |  |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| provider | com.tencent.qqgame.xq.UpdateGameFileProvider | false | false |  |  | qqgame_xq.fileProvider |  |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| provider | com.tencent.qqgame.xq.gdt.GDTProvider | false | false |  |  | com.tencent.qqgame.xq.fileprovider |  |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| service | com.qq.e.comm.DownloadService | false | false |  |  |  |  |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| activity | com.qq.e.tg.ADActivity | null/未声明 | false |  |  |  |  |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| activity | com.qq.e.tg.ADActivitySingleTop | null/未声明 | false |  |  |  |  |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| activity | com.qq.e.tg.WebAdActivity | null/未声明 | false |  | :tangramweb |  |  |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| activity | com.qq.e.tg.PortraitADActivity | null/未声明 | false |  |  |  |  |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| activity | com.qq.e.tg.LandscapeADActivity | null/未声明 | false |  |  |  |  |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| activity | com.qq.e.tg.RewardvideoPortraitADActivity | null/未声明 | false |  |  |  |  |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| activity | com.qq.e.tg.TransPortraitADActivity | null/未声明 | false |  |  |  |  |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| activity | com.qq.e.tg.RewardvideoLandscapeADActivity | null/未声明 | false |  |  |  |  |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| activity | com.tencent.gcloud.msdk.webview.WebViewActivity | null/未声明 | false |  | :msdk_inner_webview |  |  |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| activity | com.tencent.gcloud.msdk.webview.WebViewIPCActivity | null/未声明 | false |  |  |  |  |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| provider | androidx.startup.InitializationProvider | false | false |  |  | com.tencent.qqgame.xq.androidx-startup |  |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| activity | com.tencent.midas.proxyactivity.APMidasPayProxyActivity | null/未声明 | false |  | :midasPay |  |  |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| activity | com.tencent.midas.wx.APMidasWXPayActivity | true | false |  | :midasPay |  |  |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| activity | com.tencent.midas.jsbridge.APWebJSBridgeActivity | null/未声明 | false |  |  |  |  |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| activity | com.tencent.midas.qq.APMidasQQWalletActivity | true | true |  | :midasPay |  | android.intent.action.VIEW | android.intent.category.BROWSABLE;android.intent.category.DEFAULT | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| activity | com.tencent.connect.common.AssistActivity | null/未声明 | false |  |  |  |  |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| activity | com.tencent.tauth.AuthActivity | true | true |  |  |  | android.intent.action.VIEW | android.intent.category.DEFAULT;android.intent.category.BROWSABLE | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| provider | com.tencent.gcloud.msdk.common.QQFileProvider | false | false |  |  | com.tencent.qqgame.xq.QQSDKFileprovider |  |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| provider | com.tencent.gcloud.msdk.system.SystemFileProvider | false | false |  |  | com.tencent.qqgame.xq.system.provider |  |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| activity | com.tencent.gcloud.msdk.WeChatAgentActivity | true | false |  |  |  |  |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| activity-alias | com.tencent.qqgame.xq.wxapi.WXEntryActivity | true | false |  |  |  |  |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| activity | com.tencent.gcloud.msdk.qrcode.WXQrCodeActivity | false | false |  |  |  |  |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| provider | com.tencent.gcloud.msdk.common.WeChatFileProvider | false | false |  |  | com.tencent.qqgame.xq.wechat.fileprovider |  |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| service | com.heytap.msp.push.service.CompatibleDataMessageCallbackService | true | true | com.coloros.mcs.permission.SEND_MCS_MESSAGE |  |  | com.coloros.mcs.action.RECEIVE_MCS_MESSAGE |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| service | com.heytap.msp.push.service.DataMessageCallbackService | true | true | com.heytap.mcs.permission.SEND_PUSH_MESSAGE |  |  | com.heytap.mcs.action.RECEIVE_MCS_MESSAGE;com.heytap.msp.push.RECEIVE_MCS_MESSAGE |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| activity | com.tencent.android.tpush.InnerTpnsActivity | false | true |  |  |  | com.tencent.qqgame.xq.OPEN_TPNS_ACTIVITY_V2;android.intent.action.VIEW;android.intent.action | android.intent.category.DEFAULT;android.intent.category.BROWSABLE | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| receiver | com.tencent.android.tpush.XGPushReceiver | false | true |  | :xg_vip_service |  | com.tencent.android.xg.vip.action.SDK;com.tencent.android.xg.vip.action.INTERNAL_PUSH_MESSAGE;com.tencent.android.xg.vip.action.ACTION_SDK_KEEPALIVE |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| service | com.tencent.android.tpush.service.XGVipPushService | null/未声明 | false |  | :xg_vip_service |  |  |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| service | com.tencent.android.tpush.rpc.XGRemoteService | false | true |  |  |  | com.tencent.qqgame.xq.XGVIP_PUSH_ACTION |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| provider | com.tencent.android.tpush.XGPushProvider | false | false |  |  | com.tencent.qqgame.xq.msdk.XGVIP_PUSH_AUTH |  |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| provider | com.tencent.android.tpush.SettingsContentProvider | null/未声明 | false |  |  | com.tencent.qqgame.xq.TPUSH_PROVIDER |  |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| provider | com.tencent.android.tpush.XGVipPushKAProvider | true | false |  |  | com.tencent.qqgame.xq.AUTH_XGPUSH_KEEPALIVE |  |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| receiver | com.tencent.gcloud.msdk.push.MSDKXGPushReceiver | false | true |  |  |  | com.tencent.android.xg.vip.action.PUSH_MESSAGE;com.tencent.android.xg.vip.action.FEEDBACK |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| service | com.tencent.tpns.mqttchannel.services.MqttService | false | false |  | :xg_vip_service |  |  |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| provider | com.tencent.tpns.baseapi.base.SettingsContentProvider | false | false |  |  | com.tencent.qqgame.xq.XG_SETTINGS_PROVIDER |  |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| receiver | androidx.profileinstaller.ProfileInstallReceiver | true | true | android.permission.DUMP |  |  | androidx.profileinstaller.action.INSTALL_PROFILE;androidx.profileinstaller.action.SKIP_FILE;androidx.profileinstaller.action.SAVE_PROFILE;androidx.profileinstaller.action.BENCHMARK_OPERATION |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| service | com.meizu.cloud.pushsdk.NotificationService | true | false |  |  |  |  |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| receiver | com.meizu.cloud.pushsdk.MzPushSystemReceiver | false | true | com.meizu.flyme.permission.PUSH |  |  | com.meizu.flyme.push.intent.PUSH_SYSTEM |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| receiver | com.tencent.android.mzpush.MZPushMessageReceiver | true | true |  |  |  | com.meizu.flyme.push.intent.MESSAGE;com.meizu.flyme.push.intent.REGISTER.FEEDBACK;com.meizu.flyme.push.intent.UNREGISTER.FEEDBACK;com.meizu.c2dm.intent.REGISTRATION;com.meizu.c2dm.intent.RECEIVE | com.tencent.qqgame.xq | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| service | com.huawei.android.hms.tpns.HWHmsMessageService | false | true |  |  |  | com.huawei.push.action.MESSAGING_EVENT |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| receiver | com.huawei.hms.support.api.push.PushMsgReceiver | true | true | com.tencent.qqgame.xq.permission.PROCESS_PUSH_MSG |  |  | com.huawei.intent.action.PUSH_DELAY_NOTIFY;com.huawei.intent.action.PUSH |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| receiver | com.huawei.hms.support.api.push.PushReceiver | true | true | com.tencent.qqgame.xq.permission.PROCESS_PUSH_MSG |  |  | com.huawei.android.push.intent.REGISTRATION;com.huawei.android.push.intent.RECEIVE |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| service | com.huawei.hms.support.api.push.service.HmsMsgService | true | true |  | :pushservice |  | com.huawei.push.msg.NOTIFY_MSG;com.huawei.push.msg.PASSBY_MSG |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| provider | com.huawei.hms.support.api.push.PushProvider | true | false |  |  | com.tencent.qqgame.xq.huawei.push.provider |  |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| activity | com.huawei.hms.support.api.push.TransActivity | false | false |  |  |  |  |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| service | com.vivo.push.sdk.service.CommandClientService | true | false | com.push.permission.UPSTAGESERVICE |  |  |  |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| activity | com.vivo.push.sdk.LinkProxyClientActivity | false | false |  |  |  |  |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| receiver | com.tencent.android.vivopush.VivoPushMessageReceiver | false | true |  |  |  | com.vivo.pushclient.action.RECEIVE |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| provider | com.huawei.hms.aaid.InitProvider | false | false |  |  | com.tencent.qqgame.xq.aaidinitprovider |  |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| activity | com.huawei.hms.activity.BridgeActivity | false | false |  |  |  |  |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| activity | com.huawei.hms.activity.EnableServiceActivity | false | false |  |  |  |  |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| provider | com.huawei.agconnect.core.provider.AGConnectInitializeProvider | false | false |  |  | com.tencent.qqgame.xq.AGCInitializeProvider |  |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| service | com.huawei.agconnect.core.ServiceDiscovery | false | false |  |  |  |  |  | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |

## 7. 依赖 SDK（推断（inferred））

> 归类依据为**组件类名前缀**与**文件路径正则**的模式匹配，因此各 SDK 的归属结论为 **推断（inferred）**：组件侧证据 ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421，文件侧证据 ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0。每个分组的 `component_prefixes` 与 `file_pattern` 即推断依据。

共识别 14 个 SDK 分组（推断（inferred））。

| id | label | 组件数 | 文件数 | 证据 |
| --- | --- | --- | --- | --- |
| tencent-msdk-gcloud | Tencent MSDK / GCloud | 9 | 11 | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 / ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| tencent-tpns-xg | Tencent TPNS / XG push | 12 | 1 | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 / ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| huawei-hms-agc | Huawei HMS / AGC | 11 | 12 | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 / ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| oem-push | OEM push channels | 6 | 0 | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 / ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| tencent-gdt-ads | Tencent GDT ads | 9 | 0 | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 / ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| midas-payments | Midas payments | 4 | 1 | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 / ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| qq-wechat-login | QQ / WeChat login | 2 | 0 | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 / ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| gcloud-voice | GCloudVoice | 0 | 6 | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 / ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| bugly | Bugly crash reporting | 0 | 2 | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 / ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| pikafish | Pikafish engine | 0 | 2 | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 / ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| tdatamaster | TDataMaster | 0 | 1 | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 / ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| anticheat | Anti-cheat native libraries (role inferred) | 0 | 1 | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 / ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| cocos | Cocos runtime | 1 | 17 | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 / ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| httpdns-network | HTTPDNS / network | 0 | 6 | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 / ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |

### tencent-msdk-gcloud — Tencent MSDK / GCloud（推断（inferred））

- 组件前缀：`com.tencent.gcloud.msdk.`（ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421）
- 文件模式：`(^|/)MSDK|msdk_|libMSDKCore\.so$|libgcloudcore\.so$`（ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0）

| 组件 name | kind | exported | 证据 |
| --- | --- | --- | --- |
| com.tencent.gcloud.msdk.WeChatAgentActivity | activity | true | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| com.tencent.gcloud.msdk.common.QQFileProvider | provider | false | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| com.tencent.gcloud.msdk.common.WeChatFileProvider | provider | false | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| com.tencent.gcloud.msdk.core.policy.MSDKPolicyActivity | activity | true | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| com.tencent.gcloud.msdk.push.MSDKXGPushReceiver | receiver | false | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| com.tencent.gcloud.msdk.qrcode.WXQrCodeActivity | activity | false | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| com.tencent.gcloud.msdk.system.SystemFileProvider | provider | false | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| com.tencent.gcloud.msdk.webview.WebViewActivity | activity | null/未声明 | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| com.tencent.gcloud.msdk.webview.WebViewIPCActivity | activity | null/未声明 | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |

| 文件路径 | 声明字节 | 压缩字节 | 证据 |
| --- | --- | --- | --- |
| assets/MSDKBuglyConfig.json | 692 | 294 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| assets/MSDKConfig.ini | 8,335 | 3,645 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| assets/MSDKRetMsg.json | 1,679 | 675 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| assets/msdk_permission_content.html | 851 | 551 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| assets/msdk_policy_content.html | 1,460 | 677 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| assets/popup/MSDKPopupLocal.config | 1,056 | 326 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| assets/popup/MSDKPopup_0_2_2_0bba847357668ad690aef018a6771fa6.html | 851 | 551 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| assets/popup/MSDKPopup_0_2_2_f2e8f5050690e378955d1278b331cfb2.html | 1,460 | 677 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| lib/arm64-v8a/libMSDKCore.so | 5,097,808 | 1,659,344 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| lib/arm64-v8a/libgcloudcore.so | 1,493,792 | 503,792 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| res/color/msdk_button_color.xml | 484 | 217 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |

### tencent-tpns-xg — Tencent TPNS / XG push（推断（inferred））

- 组件前缀：`com.tencent.android.`、`com.tencent.tpns.`（ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421）
- 文件模式：`libtprt\.so$|XGPush`（ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0）

| 组件 name | kind | exported | 证据 |
| --- | --- | --- | --- |
| com.tencent.android.mzpush.MZPushMessageReceiver | receiver | true | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| com.tencent.android.tpush.InnerTpnsActivity | activity | false | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| com.tencent.android.tpush.SettingsContentProvider | provider | null/未声明 | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| com.tencent.android.tpush.TpnsActivity | activity | true | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| com.tencent.android.tpush.XGPushProvider | provider | false | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| com.tencent.android.tpush.XGPushReceiver | receiver | false | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| com.tencent.android.tpush.XGVipPushKAProvider | provider | true | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| com.tencent.android.tpush.rpc.XGRemoteService | service | false | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| com.tencent.android.tpush.service.XGVipPushService | service | null/未声明 | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| com.tencent.android.vivopush.VivoPushMessageReceiver | receiver | false | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| com.tencent.tpns.baseapi.base.SettingsContentProvider | provider | false | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| com.tencent.tpns.mqttchannel.services.MqttService | service | false | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |

| 文件路径 | 声明字节 | 压缩字节 | 证据 |
| --- | --- | --- | --- |
| lib/arm64-v8a/libtprt.so | 1,432,648 | 473,985 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |

### huawei-hms-agc — Huawei HMS / AGC（推断（inferred））

- 组件前缀：`com.huawei.hms.`、`com.huawei.agconnect.`、`com.huawei.android.`（ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421）
- 文件模式：`^assets/(hms|agconnect|updatesdk)|HMSCore-|agconnect-core\.properties$`（ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0）

| 组件 name | kind | exported | 证据 |
| --- | --- | --- | --- |
| com.huawei.agconnect.core.ServiceDiscovery | service | false | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| com.huawei.agconnect.core.provider.AGConnectInitializeProvider | provider | false | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| com.huawei.android.hms.tpns.HWHmsMessageService | service | false | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| com.huawei.hms.aaid.InitProvider | provider | false | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| com.huawei.hms.activity.BridgeActivity | activity | false | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| com.huawei.hms.activity.EnableServiceActivity | activity | false | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| com.huawei.hms.support.api.push.PushMsgReceiver | receiver | true | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| com.huawei.hms.support.api.push.PushProvider | provider | true | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| com.huawei.hms.support.api.push.PushReceiver | receiver | true | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| com.huawei.hms.support.api.push.TransActivity | activity | false | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| com.huawei.hms.support.api.push.service.HmsMsgService | service | true | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |

| 文件路径 | 声明字节 | 压缩字节 | 证据 |
| --- | --- | --- | --- |
| HMSCore-availableupdate.properties | 46 | 46 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| HMSCore-base.properties | 35 | 35 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| HMSCore-baselegacyapi.properties | 44 | 44 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| HMSCore-device.properties | 37 | 37 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| HMSCore-hatool.properties | 37 | 37 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| HMSCore-log.properties | 34 | 34 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| HMSCore-stats.properties | 36 | 36 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| HMSCore-ui.properties | 33 | 33 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| agconnect-core.properties | 37 | 37 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| assets/hmsincas.bks | 3,081 | 2,667 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| assets/hmsrootcas.bks | 34,844 | 24,918 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| assets/updatesdkcas.bks | 32,314 | 23,100 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |

### oem-push — OEM push channels（推断（inferred））

- 组件前缀：`com.meizu.`、`com.vivo.push.`、`com.heytap.msp.`（ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421）
- 文件模式：`$^`（ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0）

| 组件 name | kind | exported | 证据 |
| --- | --- | --- | --- |
| com.heytap.msp.push.service.CompatibleDataMessageCallbackService | service | true | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| com.heytap.msp.push.service.DataMessageCallbackService | service | true | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| com.meizu.cloud.pushsdk.MzPushSystemReceiver | receiver | false | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| com.meizu.cloud.pushsdk.NotificationService | service | true | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| com.vivo.push.sdk.LinkProxyClientActivity | activity | false | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| com.vivo.push.sdk.service.CommandClientService | service | true | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |

文件：无匹配（ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0）。

### tencent-gdt-ads — Tencent GDT ads（推断（inferred））

- 组件前缀：`com.qq.e.`（ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421）
- 文件模式：`$^`（ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0）

| 组件 name | kind | exported | 证据 |
| --- | --- | --- | --- |
| com.qq.e.comm.DownloadService | service | false | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| com.qq.e.tg.ADActivity | activity | null/未声明 | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| com.qq.e.tg.ADActivitySingleTop | activity | null/未声明 | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| com.qq.e.tg.LandscapeADActivity | activity | null/未声明 | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| com.qq.e.tg.PortraitADActivity | activity | null/未声明 | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| com.qq.e.tg.RewardvideoLandscapeADActivity | activity | null/未声明 | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| com.qq.e.tg.RewardvideoPortraitADActivity | activity | null/未声明 | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| com.qq.e.tg.TransPortraitADActivity | activity | null/未声明 | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| com.qq.e.tg.WebAdActivity | activity | null/未声明 | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |

文件：无匹配（ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0）。

### midas-payments — Midas payments（推断（inferred））

- 组件前缀：`com.tencent.midas.`（ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421）
- 文件模式：`MidasPay\.zip$`（ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0）

| 组件 name | kind | exported | 证据 |
| --- | --- | --- | --- |
| com.tencent.midas.jsbridge.APWebJSBridgeActivity | activity | null/未声明 | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| com.tencent.midas.proxyactivity.APMidasPayProxyActivity | activity | null/未声明 | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| com.tencent.midas.qq.APMidasQQWalletActivity | activity | true | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| com.tencent.midas.wx.APMidasWXPayActivity | activity | true | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |

| 文件路径 | 声明字节 | 压缩字节 | 证据 |
| --- | --- | --- | --- |
| assets/MidasPay.zip | 1,302,651 | 1,302,448 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |

### qq-wechat-login — QQ / WeChat login（推断（inferred））

- 组件前缀：`com.tencent.connect.`、`com.tencent.tauth.`（ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421）
- 文件模式：`wxapi|WXEntryActivity`（ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0）

| 组件 name | kind | exported | 证据 |
| --- | --- | --- | --- |
| com.tencent.connect.common.AssistActivity | activity | null/未声明 | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |
| com.tencent.tauth.AuthActivity | activity | true | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |

文件：无匹配（ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0）。

### gcloud-voice — GCloudVoice（推断（inferred））

- 组件前缀：（ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421）
- 文件模式：`^assets/GCloudVoice/|libGVoice\.so$`（ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0）

组件：无匹配（ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421）。

| 文件路径 | 声明字节 | 压缩字节 | 证据 |
| --- | --- | --- | --- |
| assets/GCloudVoice/cldnn_spkvector.mnn | 1,087,368 | 968,259 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| assets/GCloudVoice/config.json | 55,968 | 2,195 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| assets/GCloudVoice/libgvoicensmodel.bin | 426,692 | 143,775 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| assets/GCloudVoice/libwxvoiceembed.bin | 3,076,906 | 1,523,967 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| assets/GCloudVoice/wave_dafx_data.bin | 3,558,524 | 2,580,536 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| lib/arm64-v8a/libGVoice.so | 13,053,888 | 7,020,436 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |

### bugly — Bugly crash reporting（推断（inferred））

- 组件前缀：（ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421）
- 文件模式：`libBugly\.so$|MSDKBuglyConfig\.json$`（ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0）

组件：无匹配（ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421）。

| 文件路径 | 声明字节 | 压缩字节 | 证据 |
| --- | --- | --- | --- |
| assets/MSDKBuglyConfig.json | 692 | 294 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| lib/arm64-v8a/libBugly.so | 199,200 | 80,010 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |

### pikafish — Pikafish engine（推断（inferred））

- 组件前缀：（ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421）
- 文件模式：`libpikafishso\.so$|pikafish\.nnue$`（ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0）

组件：无匹配（ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421）。

| 文件路径 | 声明字节 | 压缩字节 | 证据 |
| --- | --- | --- | --- |
| assets/pikafish.nnue | 34,345,726 | 34,356,005 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| lib/arm64-v8a/libpikafishso.so | 756,952 | 297,400 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |

### tdatamaster — TDataMaster（推断（inferred））

- 组件前缀：（ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421）
- 文件模式：`libTDataMaster\.so$`（ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0）

组件：无匹配（ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421）。

| 文件路径 | 声明字节 | 压缩字节 | 证据 |
| --- | --- | --- | --- |
| lib/arm64-v8a/libTDataMaster.so | 799,440 | 311,005 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |

### anticheat — Anti-cheat native libraries (role inferred)（推断（inferred））

- 组件前缀：（ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421）
- 文件模式：`libtersafe\.so$`（ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0）

组件：无匹配（ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421）。

| 文件路径 | 声明字节 | 压缩字节 | 证据 |
| --- | --- | --- | --- |
| lib/arm64-v8a/libtersafe.so | 4,923,608 | 1,974,854 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |

### cocos — Cocos runtime（推断（inferred））

- 组件前缀：`com.cocos.lib.`（ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421）
- 文件模式：`libcocos\.so$|^assets/src/cocos-js/|^assets/engines/|^org/cocos2dx/`（ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0）

| 组件 name | kind | exported | 证据 |
| --- | --- | --- | --- |
| com.cocos.lib.CocosEditBoxActivity | activity | null/未声明 | ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421 |

| 文件路径 | 声明字节 | 压缩字节 | 证据 |
| --- | --- | --- | --- |
| assets/engines/v2/adapter/adapter-min.jsc | 37,592 | 37,607 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| assets/engines/v2/adapter/cache-manager-v3.jsc | 12,868 | 12,873 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| assets/engines/v2/adapter/gl-opt-mode.jsc | 7,500 | 7,505 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| assets/engines/v2/assets/internal/config.e6604.json | 1,433 | 736 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| assets/engines/v2/assets/internal/import/09/0967b326a.1f618.json | 57,712 | 5,827 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| assets/engines/v2/assets/internal/index.jsc | 292 | 297 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| assets/engines/v2/assets/internal/native/02/0275e94c-56a7-410f-bd1a-fc7483f7d14a.cea68.png | 82 | 82 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| assets/engines/v2/assets/multTextures/config.33fe1.json | 754 | 296 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| assets/engines/v2/assets/multTextures/import/0a/0a78007c6.91874.json | 7,090 | 1,379 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| assets/engines/v2/assets/multTextures/index.jsc | 3,032 | 3,037 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| assets/engines/v2/cocos/cocos2d-js-min.jsc | 337,736 | 337,841 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| assets/engines/v2/game.jsc | 3,188 | 3,193 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| assets/src/cocos-js/assets/spine-CC34fKUR.wasm | 205,175 | 80,930 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| assets/src/cocos-js/assets/spine.js.mem-pbmhlDdv.bin | 19,998 | 8,751 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| assets/src/cocos-js/cc.jsc | 362,672 | 362,787 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| lib/arm64-v8a/libcocos.so | 30,109,304 | 10,362,239 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| org/cocos2dx/okhttp3/internal/publicsuffix/publicsuffixes.gz | 34,000 | 34,000 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |

### httpdns-network — HTTPDNS / network（推断（inferred））

- 组件前缀：（ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421）
- 文件模式：`lib(HttpDnsPlugin|httpdns|itophttpdns)\.so$|network-(common|framework-compat|grs)\.properties$`（ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0）

组件：无匹配（ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421）。

| 文件路径 | 声明字节 | 压缩字节 | 证据 |
| --- | --- | --- | --- |
| lib/arm64-v8a/libHttpDnsPlugin.so | 706,720 | 238,503 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| lib/arm64-v8a/libhttpdns.so | 202,224 | 75,711 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| lib/arm64-v8a/libitophttpdns.so | 206,272 | 76,639 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| network-common.properties | 37 | 37 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| network-framework-compat.properties | 47 | 44 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| network-grs.properties | 34 | 34 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |

## 8. Top-level 资源类别（全部 8 类，观察）

| segment | 条目 entries | 声明字节 | 压缩字节 | 直接文件数 | 直接子项数 | 证据 |
| --- | --- | --- | --- | --- | --- | --- |
| `assets` | 4,468 | 190,170,538 | 161,039,220 | 0 | 71 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| `res` | 611 | 2,289,278 | 2,143,287 | 0 | 590 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| `META-INF` | 46 | 1,437,897 | 490,813 | 0 | 45 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| `lib` | 19 | 60,844,288 | 23,907,975 | 0 | 1 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| `<root>` | 18 | 22,933,579 | 9,670,255 | 18 | — | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| `kotlin` | 7 | 29,894 | 10,386 | 0 | 7 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| `okhttp3` | 2 | 41,612 | 41,543 | 0 | 1 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| `org` | 1 | 34,000 | 34,000 | 0 | 1 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |

以上 8 类合计覆盖制品全部中央目录条目（ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0）。以下逐类展开。

### 8.1 assets（`4,468` 条目，190,170,538 字节）

直接子项 71 项（观察，ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0）：

| 子项 | 类型 | 条目 | 声明字节 | 压缩字节 | 证据 |
| --- | --- | --- | --- | --- | --- |
| assets | 目录 | 4,320 | 142,567,313 | 117,943,522 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| pikafish.nnue | 文件 | 1 | 34,345,726 | 34,356,005 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| GCloudVoice | 目录 | 5 | 8,205,458 | 5,218,732 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| res | 目录 | 7 | 1,403,749 | 404,364 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| MidasPay.zip | 文件 | 1 | 1,302,651 | 1,302,448 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| src | 目录 | 17 | 813,512 | 663,459 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| engines | 目录 | 12 | 469,279 | 410,673 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| decompress_file_list.txt | 文件 | 1 | 294,539 | 64,569 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| magicbrush_v2 | 目录 | 1 | 245,804 | 245,804 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| apng_collision.png | 文件 | 1 | 93,955 | 93,955 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| sandbox | 目录 | 29 | 71,948 | 72,093 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| __tpinfo.tsc | 文件 | 1 | 61,428 | 51,004 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| hmsrootcas.bks | 文件 | 1 | 34,844 | 24,918 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| updatesdkcas.bks | 文件 | 1 | 32,314 | 23,100 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| images | 目录 | 7 | 21,473 | 21,473 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| libwbsafeedit_x86_64 | 文件 | 1 | 18,344 | 8,057 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| libwbsafeedit_64 | 文件 | 1 | 18,024 | 8,206 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| libwbsafeedit | 文件 | 1 | 17,636 | 10,100 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| libwbsafeedit_x86 | 文件 | 1 | 17,600 | 7,954 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| com.tencent.plus.blue_down.png | 文件 | 1 | 11,731 | 11,731 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| com.tencent.plus.blue_normal.png | 文件 | 1 | 11,561 | 11,561 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| com.tencent.plus.blue_disable.png | 文件 | 1 | 10,406 | 10,406 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| grs_sdk_global_route_config_opensdkService.json | 文件 | 1 | 9,896 | 1,093 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| MSDKConfig.ini | 文件 | 1 | 8,335 | 3,645 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| background.9.png | 文件 | 1 | 6,626 | 6,626 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| captcha_encrpted | 文件 | 1 | 5,440 | 4,152 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| com.tencent.plus.logo.png | 文件 | 1 | 4,854 | 4,854 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| com.tencent.plus.gray_normal.png | 文件 | 1 | 4,838 | 4,838 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| com.tencent.plus.gray_down.png | 文件 | 1 | 4,536 | 4,536 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| com.tencent.plus.gray_disable.png | 文件 | 1 | 3,801 | 3,801 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| insideslide | 目录 | 3 | 3,756 | 3,756 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| buttonPost.png | 文件 | 1 | 3,378 | 3,378 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| popup | 目录 | 3 | 3,367 | 1,554 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| buttonNegt.png | 文件 | 1 | 3,309 | 3,309 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| hmsincas.bks | 文件 | 1 | 3,081 | 2,667 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| grs_sdk_global_route_config_updatesdk.json | 文件 | 1 | 3,041 | 933 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| dexopt | 目录 | 2 | 2,850 | 2,850 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| handlers | 目录 | 2 | 2,268 | 2,278 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| wemagic | 目录 | 2 | 2,217 | 802 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| grs_sdk_global_route_config_opendevicesdk.json | 文件 | 1 | 1,922 | 357 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| MSDKRetMsg.json | 文件 | 1 | 1,679 | 675 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| com.tencent.plus.ic_success.png | 文件 | 1 | 1,677 | 1,677 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| button_green.9.png | 文件 | 1 | 1,671 | 1,671 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| com.tencent.plus.ic_error.png | 文件 | 1 | 1,522 | 1,522 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| yyb_friends.png | 文件 | 1 | 1,500 | 1,500 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| grs_sp.bks | 文件 | 1 | 1,470 | 1,389 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| msdk_policy_content.html | 文件 | 1 | 1,460 | 677 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| button_red.9.png | 文件 | 1 | 1,399 | 1,399 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| __tpinfo.tsd | 文件 | 1 | 1,323 | 850 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| yyb_weixin.png | 文件 | 1 | 1,259 | 1,259 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| yyb_qzone.png | 文件 | 1 | 1,201 | 1,201 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| yyb_qq.png | 文件 | 1 | 937 | 937 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| msdk_permission_content.html | 文件 | 1 | 851 | 551 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| MSDKBuglyConfig.json | 文件 | 1 | 692 | 294 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| main.js | 文件 | 1 | 656 | 370 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| hianalytics_njjn | 文件 | 1 | 588 | 327 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| com.tencent.plus.bar.png | 文件 | 1 | 581 | 581 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| application.js | 文件 | 1 | 552 | 296 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| yyb_appdetail_bg_floatingwindow.9.png | 文件 | 1 | 478 | 478 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| yyb_icon_back.png | 文件 | 1 | 339 | 339 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| grs_sdk_server_config.json | 文件 | 1 | 326 | 143 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| __tpcfinfo.tsa | 文件 | 1 | 272 | 277 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| __tpinfo.tsc.sig | 文件 | 1 | 256 | 261 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| __tpinfo.tsd.sig | 文件 | 1 | 256 | 261 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| yyb_topbar.9.png | 文件 | 1 | 235 | 235 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| yyb_appdetail_showmore.png | 文件 | 1 | 220 | 220 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| supplierconfig.json | 文件 | 1 | 136 | 81 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| h5_qr_back.png | 文件 | 1 | 116 | 116 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| com.tencent.open.config.json | 文件 | 1 | 56 | 48 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| __tpinfo.tp | 文件 | 1 | 12 | 14 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| __tpsinfo.t.p.sin | 文件 | 1 | 8 | 8 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |

其中 Cocos bundle 目录 68 个（观察，ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0）：

| bundle | 条目 | 声明字节 | 压缩字节 | 证据 |
| --- | --- | --- | --- | --- |
| Bundle-BasePvp | 259 | 2,503,346 | 1,547,336 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Bundle-ActivityHigh2 | 256 | 3,920,300 | 3,527,852 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Bundle-ActivityHigh | 224 | 4,848,720 | 4,100,543 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Bundle-BattleBase | 209 | 8,795,966 | 8,027,478 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Bundle-Trip | 206 | 2,428,822 | 2,022,630 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Bundle-God | 201 | 3,103,860 | 2,878,671 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Bundle-Qualifying | 172 | 4,370,701 | 3,706,107 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Bundle-DecoratePK | 168 | 2,746,119 | 2,425,087 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Bundle-QQFive | 167 | 9,738,455 | 8,162,549 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Bundle-QipuAI | 157 | 6,803,793 | 4,577,523 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Bundle-Home | 152 | 3,682,180 | 2,622,501 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Bundle-QMZL | 140 | 1,618,254 | 1,463,653 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Bundle-FaCai | 126 | 11,025,444 | 9,467,377 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Bundle-GetReward | 125 | 5,096,923 | 4,575,482 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Bundle-limitedTimeGame | 97 | 1,854,613 | 1,547,005 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Bundle-BattleCore | 94 | 6,621,980 | 5,104,260 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Bundle-Match | 94 | 4,920,594 | 3,528,529 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Bundle-ActivityYear | 91 | 4,034,451 | 3,746,287 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Bundle-Huodone | 91 | 3,324,992 | 3,154,248 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Bundle-QualifyingAnimation | 68 | 1,417,169 | 1,151,963 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Bundle-ActivityMid | 67 | 1,632,401 | 1,297,502 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Bundle-Base | 61 | 804,738 | 616,575 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Bundle-HonorRoad | 60 | 134,601 | 88,937 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Bundle-FFQ | 59 | 2,827,892 | 2,497,585 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Bundle-PVE | 59 | 1,963,699 | 1,335,927 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Bundle-ActivityLow | 53 | 1,516,814 | 1,285,156 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Bundle-ThemeDefault | 46 | 2,264,198 | 1,779,965 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Bundle-JZJZ | 45 | 2,623,703 | 2,318,609 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Bundle-Team | 45 | 3,203,823 | 2,763,869 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| jce-schemas-qqchess | 43 | 1,539,952 | 243,759 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Bundle-QiJi | 41 | 2,156,372 | 1,688,416 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Bundle-hsMatch | 41 | 2,944,770 | 2,682,679 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Bundle-AD | 39 | 2,162,755 | 1,897,360 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Bundle-DoLightChess | 38 | 932,243 | 824,906 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Bundle-levelmap | 38 | 2,280,337 | 2,214,616 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Bundle-FriendRank | 36 | 494,496 | 255,314 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Bundle-CommIcon | 33 | 1,163,889 | 1,052,748 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Bundle-GameStore | 30 | 968,863 | 527,936 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Bundle-Decorate | 29 | 398,498 | 168,944 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Bundle-TipActivity | 27 | 418,986 | 347,042 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Bundle-login | 24 | 518,037 | 481,559 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Bundle-guideFFQ | 21 | 68,350 | 46,480 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Bundle-QipuLive | 20 | 724,556 | 469,974 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Bundle-InvitePK | 19 | 1,414,200 | 1,333,991 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Bundle-vip | 19 | 541,602 | 342,863 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| resources | 18 | 230,881 | 228,694 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Bundle-MNXQ | 17 | 820,309 | 473,319 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Bundle-Mail | 16 | 2,296,997 | 2,226,419 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Bundle-playerInfo | 16 | 553,459 | 378,470 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Bundle-Hall | 14 | 1,338,005 | 1,299,138 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Bundle-guideJQ | 14 | 1,617,401 | 1,602,107 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Bundle-FaCaiZone | 13 | 273,619 | 230,838 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Bundle-ExercisePvp | 12 | 550,839 | 293,697 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Bundle-Preload | 12 | 402,628 | 319,226 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Bundle-league | 12 | 403,930 | 331,935 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| jce-schemas-wxfive | 11 | 181,236 | 33,507 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Bundle-FaCaiGuide | 10 | 207,128 | 194,827 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Bundle-bag | 10 | 195,176 | 131,797 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Bundle-RedBagActivity | 9 | 52,773 | 33,899 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Bundle-achievement | 9 | 1,053,884 | 1,011,644 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Bundle-self | 9 | 225,908 | 114,468 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Bundle-share | 8 | 81,445 | 58,589 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| main | 4 | 7,611 | 3,129 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| scripts | 4 | 3,130,306 | 2,973,741 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Bundle-Health | 3 | 28,954 | 11,103 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Bundle-RankList | 3 | 128,366 | 54,670 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| internal | 3 | 206,535 | 30,494 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| multiCommon | 3 | 23,466 | 8,018 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |

### 8.2 res（`611` 条目，2,289,278 字节）

直接子项 590 项：目录 2 个（`color`、`color-v23`），文件 588 个（观察，ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0）。

| 子项 | 类型 | 条目 | 声明字节 | 压缩字节 | 证据 |
| --- | --- | --- | --- | --- | --- |
| -D.jpg | 文件 | 1 | 391,214 | 391,214 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Je.png | 文件 | 1 | 359,327 | 359,327 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| nr.png | 文件 | 1 | 189,341 | 189,341 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| dl1.jpg | 文件 | 1 | 150,594 | 150,594 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| CC.png | 文件 | 1 | 113,814 | 113,814 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| CG.png | 文件 | 1 | 64,187 | 64,187 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Xy.png | 文件 | 1 | 64,187 | 64,187 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| dS.png | 文件 | 1 | 53,988 | 53,988 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| NC.png | 文件 | 1 | 46,277 | 46,277 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| gd.png | 文件 | 1 | 46,277 | 46,277 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Nb.jpg | 文件 | 1 | 39,790 | 39,790 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 7v.png | 文件 | 1 | 39,090 | 39,090 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| D2.png | 文件 | 1 | 39,090 | 39,090 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| dl.jpg | 文件 | 1 | 35,169 | 35,169 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 4d.png | 文件 | 1 | 19,084 | 19,084 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| jy.png | 文件 | 1 | 19,084 | 19,084 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| rR.png | 文件 | 1 | 11,521 | 11,521 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| SD.png | 文件 | 1 | 11,441 | 11,441 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| nf.png | 文件 | 1 | 11,441 | 11,441 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| N7.png | 文件 | 1 | 11,284 | 11,284 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 0m.png | 文件 | 1 | 10,859 | 10,859 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Ee.png | 文件 | 1 | 9,319 | 9,319 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 6o.png | 文件 | 1 | 9,314 | 9,314 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| op.png | 文件 | 1 | 9,299 | 9,299 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| OX.png | 文件 | 1 | 9,108 | 9,108 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Dm.png | 文件 | 1 | 7,981 | 7,981 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| th.png | 文件 | 1 | 7,750 | 7,750 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| R0.png | 文件 | 1 | 6,883 | 6,883 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| color | 目录 | 14 | 6,848 | 3,275 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| tA.png | 文件 | 1 | 6,840 | 6,840 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| hj.png | 文件 | 1 | 6,371 | 6,371 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| P3.png | 文件 | 1 | 6,275 | 6,275 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| C9.png | 文件 | 1 | 6,087 | 6,087 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| N4.png | 文件 | 1 | 6,041 | 6,041 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| kn.png | 文件 | 1 | 5,793 | 5,793 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| u3.png | 文件 | 1 | 5,793 | 5,793 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| color-v23 | 目录 | 9 | 5,788 | 2,472 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| y6.png | 文件 | 1 | 5,026 | 5,026 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| KK.xml | 文件 | 1 | 4,844 | 1,107 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 2k.png | 文件 | 1 | 4,043 | 4,043 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| qX.png | 文件 | 1 | 3,848 | 3,848 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| yX.png | 文件 | 1 | 3,848 | 3,848 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Li.xml | 文件 | 1 | 3,796 | 782 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| sR.png | 文件 | 1 | 3,556 | 3,556 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 8X.png | 文件 | 1 | 3,509 | 3,509 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Ul.png | 文件 | 1 | 3,509 | 3,509 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| e1.xml | 文件 | 1 | 3,472 | 1,104 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| YE.xml | 文件 | 1 | 3,336 | 950 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| wp.png | 文件 | 1 | 3,211 | 3,211 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| k8.png | 文件 | 1 | 3,168 | 3,168 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Vv.xml | 文件 | 1 | 2,972 | 918 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| -2.xml | 文件 | 1 | 2,960 | 949 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| vS.png | 文件 | 1 | 2,951 | 2,951 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 85.png | 文件 | 1 | 2,890 | 2,890 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Q11.9.png | 文件 | 1 | 2,834 | 2,834 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Pi.9.png | 文件 | 1 | 2,816 | 2,816 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| on.xml | 文件 | 1 | 2,780 | 742 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| q61.xml | 文件 | 1 | 2,688 | 841 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| rp.png | 文件 | 1 | 2,671 | 2,671 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 1L.xml | 文件 | 1 | 2,660 | 831 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| m6.xml | 文件 | 1 | 2,648 | 836 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Ve.xml | 文件 | 1 | 2,520 | 731 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| tj.9.png | 文件 | 1 | 2,505 | 2,505 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| dH.xml | 文件 | 1 | 2,484 | 717 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| ml.xml | 文件 | 1 | 2,468 | 912 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 33.9.png | 文件 | 1 | 2,463 | 2,463 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| C7.xml | 文件 | 1 | 2,456 | 791 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| pL.png | 文件 | 1 | 2,408 | 2,408 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Al.xml | 文件 | 1 | 2,360 | 660 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| ER.9.png | 文件 | 1 | 2,305 | 2,305 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| zO.png | 文件 | 1 | 2,253 | 2,253 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| ir.xml | 文件 | 1 | 2,232 | 791 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| q1.xml | 文件 | 1 | 2,124 | 641 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| bg.xml | 文件 | 1 | 2,112 | 794 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 2-.png | 文件 | 1 | 2,082 | 2,082 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| XS.xml | 文件 | 1 | 2,072 | 809 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 4Z.png | 文件 | 1 | 2,040 | 2,040 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| -6.png | 文件 | 1 | 2,038 | 2,038 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| _A.xml | 文件 | 1 | 1,980 | 636 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| K2.xml | 文件 | 1 | 1,952 | 578 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| A6.xml | 文件 | 1 | 1,948 | 690 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| o-.xml | 文件 | 1 | 1,916 | 667 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 0A.xml | 文件 | 1 | 1,908 | 706 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 8m.xml | 文件 | 1 | 1,908 | 706 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| xi.xml | 文件 | 1 | 1,884 | 710 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 75.xml | 文件 | 1 | 1,868 | 714 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| iX.xml | 文件 | 1 | 1,820 | 756 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| QY.png | 文件 | 1 | 1,786 | 1,786 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| J6.9.png | 文件 | 1 | 1,779 | 1,779 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| wi.9.png | 文件 | 1 | 1,731 | 1,731 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Cb.xml | 文件 | 1 | 1,728 | 703 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Pe.png | 文件 | 1 | 1,722 | 1,722 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| yP.xml | 文件 | 1 | 1,716 | 551 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| nr.xml | 文件 | 1 | 1,704 | 653 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| vH.xml | 文件 | 1 | 1,684 | 596 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| AA1.xml | 文件 | 1 | 1,656 | 433 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Df.xml | 文件 | 1 | 1,656 | 421 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| I7.xml | 文件 | 1 | 1,656 | 678 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Kv.xml | 文件 | 1 | 1,656 | 428 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| _l.xml | 文件 | 1 | 1,656 | 430 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 56.png | 文件 | 1 | 1,640 | 1,640 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| -c.png | 文件 | 1 | 1,594 | 1,594 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| -G.png | 文件 | 1 | 1,585 | 1,585 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| vD.xml | 文件 | 1 | 1,584 | 611 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Ig.xml | 文件 | 1 | 1,560 | 644 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| kB.xml | 文件 | 1 | 1,560 | 650 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| eB.9.png | 文件 | 1 | 1,544 | 1,544 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| kK.png | 文件 | 1 | 1,534 | 1,534 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| FL.xml | 文件 | 1 | 1,528 | 734 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Mr.9.png | 文件 | 1 | 1,526 | 1,526 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Lz.xml | 文件 | 1 | 1,524 | 611 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| sW.xml | 文件 | 1 | 1,524 | 610 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Ey.xml | 文件 | 1 | 1,504 | 622 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Xr.xml | 文件 | 1 | 1,492 | 712 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 4g.xml | 文件 | 1 | 1,444 | 599 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 4l.xml | 文件 | 1 | 1,432 | 592 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| E5.png | 文件 | 1 | 1,431 | 1,431 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| J7.xml | 文件 | 1 | 1,408 | 423 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| g-.png | 文件 | 1 | 1,408 | 1,408 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| -Y.xml | 文件 | 1 | 1,396 | 597 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| w7.xml | 文件 | 1 | 1,356 | 663 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| fL.xml | 文件 | 1 | 1,352 | 550 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| hl.png | 文件 | 1 | 1,346 | 1,346 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| ai.png | 文件 | 1 | 1,342 | 1,342 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 6Q.png | 文件 | 1 | 1,339 | 1,339 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Bc.png | 文件 | 1 | 1,339 | 1,339 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Iu.png | 文件 | 1 | 1,339 | 1,339 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| MJ.png | 文件 | 1 | 1,339 | 1,339 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| YH.png | 文件 | 1 | 1,339 | 1,339 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| dN.png | 文件 | 1 | 1,339 | 1,339 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| wc.png | 文件 | 1 | 1,339 | 1,339 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Tb.png | 文件 | 1 | 1,327 | 1,327 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 4C.xml | 文件 | 1 | 1,320 | 644 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| TK.xml | 文件 | 1 | 1,304 | 567 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| LO.xml | 文件 | 1 | 1,296 | 500 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| wi1.9.png | 文件 | 1 | 1,243 | 1,243 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 4W.xml | 文件 | 1 | 1,228 | 538 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| LN.xml | 文件 | 1 | 1,208 | 471 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Vq.png | 文件 | 1 | 1,208 | 1,208 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Rx.xml | 文件 | 1 | 1,196 | 397 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| V1.xml | 文件 | 1 | 1,196 | 397 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| yP.png | 文件 | 1 | 1,194 | 1,194 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| q6.xml | 文件 | 1 | 1,180 | 469 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| bb.xml | 文件 | 1 | 1,172 | 461 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| _W.png | 文件 | 1 | 1,171 | 1,171 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| yq.png | 文件 | 1 | 1,171 | 1,171 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| DP.xml | 文件 | 1 | 1,160 | 409 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Ez.xml | 文件 | 1 | 1,160 | 423 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| z_.xml | 文件 | 1 | 1,160 | 423 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| UM1.png | 文件 | 1 | 1,154 | 1,154 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Ot.xml | 文件 | 1 | 1,152 | 522 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| PF.xml | 文件 | 1 | 1,128 | 393 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| dp.xml | 文件 | 1 | 1,128 | 395 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| s6.xml | 文件 | 1 | 1,128 | 396 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| xs.xml | 文件 | 1 | 1,128 | 389 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| zH.xml | 文件 | 1 | 1,116 | 524 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| F4.png | 文件 | 1 | 1,105 | 1,105 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| -u.xml | 文件 | 1 | 1,100 | 354 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Ue.png | 文件 | 1 | 1,098 | 1,098 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| gV.9.png | 文件 | 1 | 1,098 | 1,098 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 3z.xml | 文件 | 1 | 1,096 | 554 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| FM.9.png | 文件 | 1 | 1,096 | 1,096 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| E7.xml | 文件 | 1 | 1,064 | 338 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| ZQ.xml | 文件 | 1 | 1,064 | 520 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| ll.xml | 文件 | 1 | 1,064 | 338 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 43.png | 文件 | 1 | 1,063 | 1,063 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| UO.xml | 文件 | 1 | 1,056 | 499 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| DS.xml | 文件 | 1 | 1,052 | 485 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| C6.xml | 文件 | 1 | 1,044 | 319 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 6I.xml | 文件 | 1 | 1,028 | 487 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Ow.xml | 文件 | 1 | 1,028 | 380 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| WO.xml | 文件 | 1 | 1,028 | 373 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| sl.png | 文件 | 1 | 1,022 | 1,022 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| b9.xml | 文件 | 1 | 1,020 | 536 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 3T.xml | 文件 | 1 | 1,016 | 357 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| ih.xml | 文件 | 1 | 1,012 | 319 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| uo.xml | 文件 | 1 | 1,012 | 319 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Bx.xml | 文件 | 1 | 1,000 | 492 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| bO.xml | 文件 | 1 | 1,000 | 338 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 33.png | 文件 | 1 | 994 | 994 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| fk.png | 文件 | 1 | 990 | 990 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| SS.xml | 文件 | 1 | 988 | 420 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| eQ.xml | 文件 | 1 | 988 | 429 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 9t.png | 文件 | 1 | 984 | 984 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 07.xml | 文件 | 1 | 980 | 417 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Ge.xml | 文件 | 1 | 980 | 514 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| pe.xml | 文件 | 1 | 980 | 417 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| uB.9.png | 文件 | 1 | 966 | 966 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| VD.png | 文件 | 1 | 962 | 962 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| It.xml | 文件 | 1 | 960 | 400 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Pj.xml | 文件 | 1 | 960 | 400 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| jS.xml | 文件 | 1 | 952 | 462 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| V4.png | 文件 | 1 | 946 | 946 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| gH.xml | 文件 | 1 | 936 | 451 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Si.png | 文件 | 1 | 934 | 934 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| WT.xml | 文件 | 1 | 932 | 394 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 2D.xml | 文件 | 1 | 920 | 471 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| BO.png | 文件 | 1 | 909 | 909 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| nH.xml | 文件 | 1 | 908 | 320 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| mT.png | 文件 | 1 | 895 | 895 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 8j.png | 文件 | 1 | 884 | 884 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| YJ.png | 文件 | 1 | 884 | 884 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Ww.png | 文件 | 1 | 883 | 883 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| gb.png | 文件 | 1 | 883 | 883 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| ii.png | 文件 | 1 | 879 | 879 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| oB.xml | 文件 | 1 | 876 | 416 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| cf.xml | 文件 | 1 | 872 | 387 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| qv.xml | 文件 | 1 | 872 | 327 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| TE.png | 文件 | 1 | 870 | 870 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 5k.png | 文件 | 1 | 865 | 865 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| rH.png | 文件 | 1 | 865 | 865 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| MP.xml | 文件 | 1 | 864 | 443 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Px.xml | 文件 | 1 | 864 | 443 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| e2.xml | 文件 | 1 | 856 | 394 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| HA.xml | 文件 | 1 | 852 | 376 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| v2.xml | 文件 | 1 | 852 | 377 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Ml.9.png | 文件 | 1 | 851 | 851 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| _t.xml | 文件 | 1 | 848 | 418 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| vc.xml | 文件 | 1 | 848 | 433 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| zq.xml | 文件 | 1 | 840 | 423 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| AX.png | 文件 | 1 | 836 | 836 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| jw.xml | 文件 | 1 | 832 | 394 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Ov.xml | 文件 | 1 | 828 | 455 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Yt.9.png | 文件 | 1 | 825 | 825 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| cR.png | 文件 | 1 | 823 | 823 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| xR.png | 文件 | 1 | 823 | 823 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| dV.xml | 文件 | 1 | 816 | 343 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| gA.xml | 文件 | 1 | 816 | 342 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| qr.9.png | 文件 | 1 | 813 | 813 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| MN.xml | 文件 | 1 | 812 | 451 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Mu.xml | 文件 | 1 | 812 | 322 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| YC.png | 文件 | 1 | 798 | 798 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| iw.xml | 文件 | 1 | 796 | 435 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| NU.xml | 文件 | 1 | 792 | 376 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| p7.xml | 文件 | 1 | 792 | 388 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| FY.png | 文件 | 1 | 785 | 785 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| f9.png | 文件 | 1 | 785 | 785 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| R6.xml | 文件 | 1 | 780 | 381 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Wm.png | 文件 | 1 | 779 | 779 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| bK.9.png | 文件 | 1 | 776 | 776 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Pi.png | 文件 | 1 | 774 | 774 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| oz.xml | 文件 | 1 | 772 | 421 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| B8.xml | 文件 | 1 | 768 | 394 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| H1.xml | 文件 | 1 | 756 | 405 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Qw.xml | 文件 | 1 | 756 | 291 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| oR.9.png | 文件 | 1 | 754 | 754 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| a6.png | 文件 | 1 | 753 | 753 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Gm.png | 文件 | 1 | 749 | 749 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| _a.xml | 文件 | 1 | 748 | 298 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| F8.9.png | 文件 | 1 | 738 | 738 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 7v.xml | 文件 | 1 | 736 | 347 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Kq.xml | 文件 | 1 | 736 | 401 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| aD.xml | 文件 | 1 | 716 | 324 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| r0.png | 文件 | 1 | 715 | 715 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| hu.xml | 文件 | 1 | 692 | 382 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| gZ.xml | 文件 | 1 | 688 | 302 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| rE.xml | 文件 | 1 | 688 | 305 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Ts.xml | 文件 | 1 | 684 | 359 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Ks.xml | 文件 | 1 | 680 | 301 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| gl.xml | 文件 | 1 | 680 | 299 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 6m.xml | 文件 | 1 | 676 | 278 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| v-.xml | 文件 | 1 | 664 | 288 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| kI.png | 文件 | 1 | 659 | 659 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 3o.xml | 文件 | 1 | 656 | 312 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Vu.xml | 文件 | 1 | 656 | 289 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| YQ1.xml | 文件 | 1 | 656 | 314 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| kS.png | 文件 | 1 | 653 | 653 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| BG.png | 文件 | 1 | 651 | 651 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| iR.png | 文件 | 1 | 643 | 643 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 3c.xml | 文件 | 1 | 640 | 339 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Fg.xml | 文件 | 1 | 640 | 361 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| SU.xml | 文件 | 1 | 640 | 350 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 31.png | 文件 | 1 | 637 | 637 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| hT.png | 文件 | 1 | 634 | 634 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| VW.png | 文件 | 1 | 631 | 631 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| fM.png | 文件 | 1 | 628 | 628 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| jw.png | 文件 | 1 | 628 | 628 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| -r.png | 文件 | 1 | 624 | 624 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| HU.png | 文件 | 1 | 624 | 624 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| gi.xml | 文件 | 1 | 624 | 246 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| aW.png | 文件 | 1 | 623 | 623 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| xD.png | 文件 | 1 | 623 | 623 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| jh.9.png | 文件 | 1 | 618 | 618 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 4u.xml | 文件 | 1 | 616 | 264 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| KE.xml | 文件 | 1 | 616 | 290 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| K3.xml | 文件 | 1 | 612 | 333 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| aA.xml | 文件 | 1 | 612 | 310 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| cw.xml | 文件 | 1 | 600 | 331 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 10.png | 文件 | 1 | 599 | 599 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| -s.xml | 文件 | 1 | 596 | 265 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 6q.xml | 文件 | 1 | 596 | 254 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Cl.xml | 文件 | 1 | 596 | 254 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| OQ.xml | 文件 | 1 | 596 | 262 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| gV.png | 文件 | 1 | 596 | 596 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| U_.png | 文件 | 1 | 595 | 595 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 9V.png | 文件 | 1 | 593 | 593 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Uu.xml | 文件 | 1 | 588 | 295 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| nz.xml | 文件 | 1 | 588 | 252 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| nd.png | 文件 | 1 | 585 | 585 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| vb.png | 文件 | 1 | 580 | 580 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Rq.xml | 文件 | 1 | 576 | 295 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Zz.png | 文件 | 1 | 566 | 566 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| _7.png | 文件 | 1 | 563 | 563 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Vy.png | 文件 | 1 | 561 | 561 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| vc.png | 文件 | 1 | 561 | 561 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 8s.xml | 文件 | 1 | 548 | 297 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| HQ.xml | 文件 | 1 | 548 | 268 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Xw.xml | 文件 | 1 | 548 | 268 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| xb.xml | 文件 | 1 | 548 | 268 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| HS.9.png | 文件 | 1 | 541 | 541 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| CS.png | 文件 | 1 | 540 | 540 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| TU.png | 文件 | 1 | 538 | 538 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Dl.png | 文件 | 1 | 537 | 537 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| b6.png | 文件 | 1 | 537 | 537 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| iG.png | 文件 | 1 | 536 | 536 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| -o.xml | 文件 | 1 | 532 | 285 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 3m.xml | 文件 | 1 | 532 | 253 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| F6.xml | 文件 | 1 | 532 | 265 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| FZ.xml | 文件 | 1 | 532 | 253 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| MR.xml | 文件 | 1 | 532 | 272 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| NN.xml | 文件 | 1 | 532 | 265 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| ft.xml | 文件 | 1 | 532 | 277 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| h0.xml | 文件 | 1 | 532 | 269 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 65.xml | 文件 | 1 | 528 | 283 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| rb.9.png | 文件 | 1 | 525 | 525 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Cg.9.png | 文件 | 1 | 524 | 524 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 1y.xml | 文件 | 1 | 516 | 246 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| nl.xml | 文件 | 1 | 516 | 244 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| x1.xml | 文件 | 1 | 516 | 241 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 48.png | 文件 | 1 | 513 | 513 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 9Z.png | 文件 | 1 | 513 | 513 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| N9.xml | 文件 | 1 | 508 | 258 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| eU.xml | 文件 | 1 | 508 | 259 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| CU.png | 文件 | 1 | 504 | 504 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| fb.png | 文件 | 1 | 490 | 490 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 7F.9.png | 文件 | 1 | 484 | 484 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Gn.xml | 文件 | 1 | 484 | 226 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Hl.xml | 文件 | 1 | 484 | 226 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| PA.xml | 文件 | 1 | 484 | 225 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Zw.xml | 文件 | 1 | 484 | 226 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| cD.xml | 文件 | 1 | 484 | 226 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| f1.xml | 文件 | 1 | 484 | 225 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| hd.xml | 文件 | 1 | 484 | 226 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| k0.xml | 文件 | 1 | 484 | 224 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| I3.png | 文件 | 1 | 476 | 476 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Zk.png | 文件 | 1 | 472 | 472 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| tq.png | 文件 | 1 | 472 | 472 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 3V.png | 文件 | 1 | 469 | 469 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 36.xml | 文件 | 1 | 468 | 232 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Y4.png | 文件 | 1 | 465 | 465 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| zw.png | 文件 | 1 | 465 | 465 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 0b.xml | 文件 | 1 | 464 | 230 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 7i.xml | 文件 | 1 | 464 | 244 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| AA.xml | 文件 | 1 | 464 | 242 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| E4.xml | 文件 | 1 | 464 | 242 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| FA.xml | 文件 | 1 | 464 | 241 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| NI.xml | 文件 | 1 | 464 | 230 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Ph.xml | 文件 | 1 | 464 | 249 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| RW.xml | 文件 | 1 | 464 | 244 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Sr.png | 文件 | 1 | 464 | 464 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| St.xml | 文件 | 1 | 464 | 268 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Ta.xml | 文件 | 1 | 464 | 242 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| _I.xml | 文件 | 1 | 464 | 243 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| jI.xml | 文件 | 1 | 464 | 268 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| oz1.xml | 文件 | 1 | 464 | 230 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 4P.png | 文件 | 1 | 452 | 452 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| C91.png | 文件 | 1 | 452 | 452 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| YQ.xml | 文件 | 1 | 452 | 265 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| tb.xml | 文件 | 1 | 452 | 265 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| tL.png | 文件 | 1 | 451 | 451 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Fc.xml | 文件 | 1 | 448 | 216 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Ug.xml | 文件 | 1 | 448 | 216 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| id.xml | 文件 | 1 | 448 | 216 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| mt.xml | 文件 | 1 | 448 | 218 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| pc.png | 文件 | 1 | 448 | 448 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| st.9.png | 文件 | 1 | 448 | 448 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Z4.png | 文件 | 1 | 445 | 445 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| XI.png | 文件 | 1 | 443 | 443 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| KV.png | 文件 | 1 | 442 | 442 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| sY.png | 文件 | 1 | 442 | 442 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| SH.xml | 文件 | 1 | 440 | 261 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| iL.xml | 文件 | 1 | 440 | 260 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| r-.xml | 文件 | 1 | 440 | 251 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| AB.9.png | 文件 | 1 | 437 | 437 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| YW.png | 文件 | 1 | 434 | 434 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 0I1.png | 文件 | 1 | 432 | 432 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Xp.9.png | 文件 | 1 | 430 | 430 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Z4.xml | 文件 | 1 | 424 | 199 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| z1.xml | 文件 | 1 | 424 | 199 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Ou.png | 文件 | 1 | 422 | 422 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 6p.xml | 文件 | 1 | 420 | 224 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| X5.png | 文件 | 1 | 420 | 420 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| OM.png | 文件 | 1 | 418 | 418 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| cM.9.png | 文件 | 1 | 417 | 417 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| VW1.png | 文件 | 1 | 415 | 415 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| dp.png | 文件 | 1 | 414 | 414 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| sj.png | 文件 | 1 | 412 | 412 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 06.png | 文件 | 1 | 404 | 404 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| k_.png | 文件 | 1 | 403 | 403 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| r0.xml | 文件 | 1 | 400 | 214 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| hg.png | 文件 | 1 | 396 | 396 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| jR.xml | 文件 | 1 | 396 | 228 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| ns.png | 文件 | 1 | 396 | 396 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| qQ.xml | 文件 | 1 | 396 | 229 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| s1.xml | 文件 | 1 | 396 | 225 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| v8.xml | 文件 | 1 | 396 | 227 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| z3.xml | 文件 | 1 | 396 | 228 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| pF.9.png | 文件 | 1 | 395 | 395 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| n0.png | 文件 | 1 | 391 | 391 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 43.xml | 文件 | 1 | 388 | 231 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 6e.xml | 文件 | 1 | 388 | 218 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Gn1.xml | 文件 | 1 | 388 | 217 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| gT.xml | 文件 | 1 | 388 | 218 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| vp.xml | 文件 | 1 | 388 | 216 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Cd.png | 文件 | 1 | 384 | 384 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| xW.png | 文件 | 1 | 384 | 384 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 3X.png | 文件 | 1 | 375 | 375 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| UM.png | 文件 | 1 | 375 | 375 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| LT.xml | 文件 | 1 | 372 | 185 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| NR.xml | 文件 | 1 | 372 | 184 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| OK.xml | 文件 | 1 | 372 | 185 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Zm.xml | 文件 | 1 | 372 | 182 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 72.xml | 文件 | 1 | 364 | 201 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Fx.xml | 文件 | 1 | 364 | 210 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| qK.xml | 文件 | 1 | 364 | 218 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| cG.png | 文件 | 1 | 362 | 362 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Dx.xml | 文件 | 1 | 356 | 199 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| V9.png | 文件 | 1 | 356 | 356 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| ld.9.png | 文件 | 1 | 345 | 345 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| x5.9.png | 文件 | 1 | 345 | 345 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 6G.png | 文件 | 1 | 339 | 339 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| lW.xml | 文件 | 1 | 336 | 174 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| fx.png | 文件 | 1 | 335 | 335 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| LZ.9.png | 文件 | 1 | 333 | 333 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| jD.9.png | 文件 | 1 | 330 | 330 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 7u.xml | 文件 | 1 | 328 | 190 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| ej.xml | 文件 | 1 | 328 | 190 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Tl.9.png | 文件 | 1 | 327 | 327 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| qr.png | 文件 | 1 | 326 | 326 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| n_.png | 文件 | 1 | 324 | 324 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| ox.xml | 文件 | 1 | 324 | 185 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| va.png | 文件 | 1 | 322 | 322 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| TQ.png | 文件 | 1 | 321 | 321 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Gb.xml | 文件 | 1 | 320 | 190 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| YF.xml | 文件 | 1 | 320 | 190 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| MA.png | 文件 | 1 | 319 | 319 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| sL.9.png | 文件 | 1 | 318 | 318 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| uu.png | 文件 | 1 | 318 | 318 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| wW.png | 文件 | 1 | 317 | 317 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| zZ.png | 文件 | 1 | 317 | 317 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| BR.png | 文件 | 1 | 316 | 316 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Jo.xml | 文件 | 1 | 316 | 187 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Uf.png | 文件 | 1 | 316 | 316 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| ug.xml | 文件 | 1 | 316 | 187 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 6E.png | 文件 | 1 | 310 | 310 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| FG.png | 文件 | 1 | 307 | 307 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Cv.xml | 文件 | 1 | 304 | 174 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Vl.xml | 文件 | 1 | 304 | 174 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Ui.png | 文件 | 1 | 290 | 290 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| cp.png | 文件 | 1 | 290 | 290 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| ca.9.png | 文件 | 1 | 286 | 286 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Yh.png | 文件 | 1 | 281 | 281 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| lo.9.png | 文件 | 1 | 281 | 281 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 8w.9.png | 文件 | 1 | 280 | 280 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| eW.png | 文件 | 1 | 279 | 279 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| JV.png | 文件 | 1 | 278 | 278 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| YW1.png | 文件 | 1 | 275 | 275 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 8T.png | 文件 | 1 | 272 | 272 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Of1.9.png | 文件 | 1 | 272 | 272 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 7t.png | 文件 | 1 | 271 | 271 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 2K.png | 文件 | 1 | 270 | 270 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| nb.png | 文件 | 1 | 270 | 270 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| fr.9.png | 文件 | 1 | 267 | 267 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| vd.png | 文件 | 1 | 267 | 267 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| wT.png | 文件 | 1 | 267 | 267 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| FH.png | 文件 | 1 | 266 | 266 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| cm.png | 文件 | 1 | 264 | 264 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| l2.xml | 文件 | 1 | 264 | 152 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| sX.png | 文件 | 1 | 264 | 264 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| W7.png | 文件 | 1 | 263 | 263 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Er.png | 文件 | 1 | 262 | 262 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| VK.9.png | 文件 | 1 | 260 | 260 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Of.9.png | 文件 | 1 | 258 | 258 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 9P.png | 文件 | 1 | 254 | 254 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| NV.png | 文件 | 1 | 254 | 254 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| aN.png | 文件 | 1 | 252 | 252 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| tr.9.png | 文件 | 1 | 252 | 252 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 93.9.png | 文件 | 1 | 247 | 247 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 5z.9.png | 文件 | 1 | 245 | 245 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Dt.9.png | 文件 | 1 | 244 | 244 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| _6.9.png | 文件 | 1 | 244 | 244 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| fZ.9.png | 文件 | 1 | 237 | 237 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Kp.9.png | 文件 | 1 | 236 | 236 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| oK.png | 文件 | 1 | 236 | 236 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| X3.9.png | 文件 | 1 | 235 | 235 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| lI.9.png | 文件 | 1 | 233 | 233 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 7P.9.png | 文件 | 1 | 229 | 229 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| au.9.png | 文件 | 1 | 229 | 229 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| NM.9.png | 文件 | 1 | 228 | 228 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| bW.png | 文件 | 1 | 228 | 228 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 5J.png | 文件 | 1 | 227 | 227 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| vy.9.png | 文件 | 1 | 226 | 226 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| T2.9.png | 文件 | 1 | 225 | 225 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Xs.9.png | 文件 | 1 | 225 | 225 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| wN.png | 文件 | 1 | 224 | 224 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| O3.9.png | 文件 | 1 | 223 | 223 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| eK.9.png | 文件 | 1 | 223 | 223 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| E2.9.png | 文件 | 1 | 222 | 222 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 8V.9.png | 文件 | 1 | 221 | 221 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| dH.9.png | 文件 | 1 | 221 | 221 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| yO.9.png | 文件 | 1 | 221 | 221 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| vD.9.png | 文件 | 1 | 218 | 218 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| fD.9.png | 文件 | 1 | 217 | 217 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| s2.9.png | 文件 | 1 | 217 | 217 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Xs1.9.png | 文件 | 1 | 216 | 216 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Pq.9.png | 文件 | 1 | 215 | 215 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| hj.9.png | 文件 | 1 | 215 | 215 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| ee.png | 文件 | 1 | 214 | 214 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| gG.9.png | 文件 | 1 | 214 | 214 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 09.9.png | 文件 | 1 | 212 | 212 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Fx.9.png | 文件 | 1 | 212 | 212 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| fv.9.png | 文件 | 1 | 212 | 212 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| jK.9.png | 文件 | 1 | 212 | 212 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| tM.9.png | 文件 | 1 | 212 | 212 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Q1.9.png | 文件 | 1 | 211 | 211 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| dv.9.png | 文件 | 1 | 210 | 210 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Lq.9.png | 文件 | 1 | 209 | 209 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| wK.9.png | 文件 | 1 | 209 | 209 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| J8.9.png | 文件 | 1 | 208 | 208 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Us.9.png | 文件 | 1 | 208 | 208 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| d1.9.png | 文件 | 1 | 208 | 208 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 0H.9.png | 文件 | 1 | 207 | 207 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 2C.9.png | 文件 | 1 | 207 | 207 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Mz.9.png | 文件 | 1 | 207 | 207 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 09.png | 文件 | 1 | 206 | 206 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Ti.png | 文件 | 1 | 206 | 206 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Jg.png | 文件 | 1 | 205 | 205 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| m9.9.png | 文件 | 1 | 205 | 205 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 7T.9.png | 文件 | 1 | 204 | 204 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| G7.png | 文件 | 1 | 203 | 203 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| In.9.png | 文件 | 1 | 203 | 203 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| QD.9.png | 文件 | 1 | 202 | 202 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| -l.png | 文件 | 1 | 201 | 201 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| IC.png | 文件 | 1 | 201 | 201 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| SI.png | 文件 | 1 | 201 | 201 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 9X.9.png | 文件 | 1 | 200 | 200 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| eX.png | 文件 | 1 | 199 | 199 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| gL.9.png | 文件 | 1 | 199 | 199 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| zy.png | 文件 | 1 | 199 | 199 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| V-1.9.png | 文件 | 1 | 198 | 198 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 3_.png | 文件 | 1 | 197 | 197 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| e4.9.png | 文件 | 1 | 196 | 196 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| mU.png | 文件 | 1 | 196 | 196 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| j9.9.png | 文件 | 1 | 194 | 194 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| v6.9.png | 文件 | 1 | 194 | 194 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| wL.9.png | 文件 | 1 | 192 | 192 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| h0.9.png | 文件 | 1 | 190 | 190 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| V-.9.png | 文件 | 1 | 189 | 189 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| TF.9.png | 文件 | 1 | 187 | 187 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| n9.9.png | 文件 | 1 | 187 | 187 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 4r.png | 文件 | 1 | 186 | 186 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 72.9.png | 文件 | 1 | 186 | 186 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Ac.9.png | 文件 | 1 | 186 | 186 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| bu.9.png | 文件 | 1 | 186 | 186 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 0I.png | 文件 | 1 | 185 | 185 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| j-.9.png | 文件 | 1 | 184 | 184 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| NP.9.png | 文件 | 1 | 182 | 182 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 5j.9.png | 文件 | 1 | 181 | 181 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| CA.9.png | 文件 | 1 | 178 | 178 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Eb.9.png | 文件 | 1 | 178 | 178 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| YH.9.png | 文件 | 1 | 178 | 178 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| ii.9.png | 文件 | 1 | 178 | 178 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| kK.9.png | 文件 | 1 | 178 | 178 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| FJ.png | 文件 | 1 | 175 | 175 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| BO1.png | 文件 | 1 | 173 | 173 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 6w.9.png | 文件 | 1 | 171 | 171 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| L_.png | 文件 | 1 | 171 | 171 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 4_.9.png | 文件 | 1 | 167 | 167 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Fx1.9.png | 文件 | 1 | 167 | 167 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| ei.9.png | 文件 | 1 | 167 | 167 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 11.png | 文件 | 1 | 159 | 159 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| rn.png | 文件 | 1 | 145 | 145 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Ot.png | 文件 | 1 | 138 | 138 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 94.png | 文件 | 1 | 128 | 128 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| 6T.png | 文件 | 1 | 124 | 124 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| M6.xml | 文件 | 1 | 124 | 68 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Of.xml | 文件 | 1 | 124 | 68 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| XM.xml | 文件 | 1 | 124 | 68 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| LD.png | 文件 | 1 | 107 | 107 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| Qv.png | 文件 | 1 | 98 | 98 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |

### 8.3 META-INF（`46` 条目，1,437,897 字节）

直接子项 45 项：目录 2 个（`services`、`com`），文件 43 个（观察，ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0）。

| 子项 | 类型 | 条目 | 声明字节 | 压缩字节 | 证据 |
| --- | --- | --- | --- | --- | --- |
| QQGAMEAN.SF | 文件 | 1 | 718,111 | 264,322 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| MANIFEST.MF | 文件 | 1 | 717,987 | 225,064 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| QQGAMEAN.RSA | 文件 | 1 | 918 | 630 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| services | 目录 | 2 | 106 | 99 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| androidx.lifecycle_lifecycle-viewmodel-savedstate.version | 文件 | 1 | 85 | 74 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| androidx.lifecycle_lifecycle-livedata-core.version | 文件 | 1 | 78 | 67 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| androidx.lifecycle_lifecycle-viewmodel.version | 文件 | 1 | 74 | 63 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| androidx.lifecycle_lifecycle-livedata.version | 文件 | 1 | 73 | 62 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| androidx.lifecycle_lifecycle-process.version | 文件 | 1 | 72 | 60 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| androidx.lifecycle_lifecycle-runtime.version | 文件 | 1 | 72 | 61 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| androidx.arch.core_core-runtime.version | 文件 | 1 | 67 | 61 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| com | 目录 | 1 | 56 | 52 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| androidx.core_core-ktx.version | 文件 | 1 | 7 | 7 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| androidx.core_core.version | 文件 | 1 | 7 | 7 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| androidx.activity_activity.version | 文件 | 1 | 6 | 6 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| androidx.annotation_annotation-experimental.version | 文件 | 1 | 6 | 6 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| androidx.appcompat_appcompat-resources.version | 文件 | 1 | 6 | 6 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| androidx.asynclayoutinflater_asynclayoutinflater.version | 文件 | 1 | 6 | 6 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| androidx.coordinatorlayout_coordinatorlayout.version | 文件 | 1 | 6 | 6 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| androidx.cursoradapter_cursoradapter.version | 文件 | 1 | 6 | 6 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| androidx.customview_customview.version | 文件 | 1 | 6 | 6 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| androidx.documentfile_documentfile.version | 文件 | 1 | 6 | 6 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| androidx.drawerlayout_drawerlayout.version | 文件 | 1 | 6 | 6 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| androidx.emoji2_emoji2-views-helper.version | 文件 | 1 | 6 | 6 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| androidx.emoji2_emoji2.version | 文件 | 1 | 6 | 6 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| androidx.fragment_fragment.version | 文件 | 1 | 6 | 6 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| androidx.interpolator_interpolator.version | 文件 | 1 | 6 | 6 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| androidx.legacy_legacy-support-core-ui.version | 文件 | 1 | 6 | 6 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| androidx.legacy_legacy-support-core-utils.version | 文件 | 1 | 6 | 6 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| androidx.loader_loader.version | 文件 | 1 | 6 | 6 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| androidx.localbroadcastmanager_localbroadcastmanager.version | 文件 | 1 | 6 | 6 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| androidx.print_print.version | 文件 | 1 | 6 | 6 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| androidx.profileinstaller_profileinstaller.version | 文件 | 1 | 6 | 6 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| androidx.recyclerview_recyclerview.version | 文件 | 1 | 6 | 6 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| androidx.savedstate_savedstate.version | 文件 | 1 | 6 | 6 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| androidx.slidingpanelayout_slidingpanelayout.version | 文件 | 1 | 6 | 6 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| androidx.startup_startup-runtime.version | 文件 | 1 | 6 | 6 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| androidx.swiperefreshlayout_swiperefreshlayout.version | 文件 | 1 | 6 | 6 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| androidx.tracing_tracing.version | 文件 | 1 | 6 | 6 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| androidx.vectordrawable_vectordrawable-animated.version | 文件 | 1 | 6 | 6 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| androidx.vectordrawable_vectordrawable.version | 文件 | 1 | 6 | 6 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| androidx.versionedparcelable_versionedparcelable.version | 文件 | 1 | 6 | 6 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| androidx.viewpager_viewpager.version | 文件 | 1 | 6 | 6 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| kotlinx_coroutines_android.version | 文件 | 1 | 5 | 5 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| kotlinx_coroutines_core.version | 文件 | 1 | 5 | 5 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |

### 8.4 lib（`19` 条目，60,844,288 字节）

直接子项：`arm64-v8a`（观察，ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0）；该 ABI 下 19 个原生库见第 3 节。

### 8.5 <root> 根文件（`18` 条目，22,933,579 字节）

根目录直接文件 18 个（观察，ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0）：

| 路径 | 声明字节 | 压缩字节 | artifact_kind | SHA-256 | 证据 |
| --- | --- | --- | --- | --- | --- |
| AndroidManifest.xml | 43,068 | 8,817 | resource | a7c0034ff66f2c52be47a09086cebc010cf53c2cdd8fd34757cd456e1f2a38f4 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| DebugProbesKt.bin | 1,738 | 782 | resource | 158a19eb94aa2f3e2f459db69ee10276c73b945dd6c5f8fc223cf2d85e2b5e33 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| HMSCore-availableupdate.properties | 46 | 46 | resource | 0bb8a551b03e02e446b888ec9f1686bca93d2cf88ea52e52a25bdf0b0f8f097c | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| HMSCore-base.properties | 35 | 35 | resource | ca7487885fd4c74e383ad9fca91a63dc7e647554b8f38cb06aee84b0e6a1faaa | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| HMSCore-baselegacyapi.properties | 44 | 44 | resource | 9ee04e49feda995446809d29962ce1d353c9f618e1f3b4d880df2235489932b9 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| HMSCore-device.properties | 37 | 37 | resource | 82c7bb00e3943772f7016a04ec0f4d1a1c63177f40c41969d6c116373eaf48ca | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| HMSCore-hatool.properties | 37 | 37 | resource | 2d9fdbfab908fdcee9451ed01ccd4356fa4dde9859bd55a2a52d6d03c9010fb5 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| HMSCore-log.properties | 34 | 34 | resource | 10ec566027b8c78d0bf05b949ba35333789e2ae904798b5d06729a15fb51f930 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| HMSCore-stats.properties | 36 | 36 | resource | 0a705a7a78b7640dd7c0de6dfc40df8717c1e7c2be2951d48711c5ede35045fe | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| HMSCore-ui.properties | 33 | 33 | resource | 81dc51daa183f13e12420103aa3456e0f86076bb2796f424f6b599de760bdb9d | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| agconnect-core.properties | 37 | 37 | resource | 3ae6edf807ae2a5847a50740324d33d1d163a1fde28221cc334fab85f7e8fe49 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| classes.dex | 8,390,780 | 3,501,535 | resource | 022bb0d401b9ba8fe719c9dfd74c8d5e9fd30b87fa83440f462a8ca056e302eb | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| classes2.dex | 9,799,776 | 4,118,386 | resource | a941fec492278c490f1890f9dd9f30bc8fd967efdf3ed131c022dd9637724b0b | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| classes3.dex | 4,237,412 | 1,579,933 | resource | 1977d13b1fe96d1a8582c50976b06bc5a7a50c1dc295e3a33b0447aefbda1e2c | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| network-common.properties | 37 | 37 | resource | e2b52a1d069d489f485d3c369a3ede2f18718ce3e6d50889747b6593cf3691f9 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| network-framework-compat.properties | 47 | 44 | resource | 4259134966f6a1f601cf570d3e13c94c2e64b36eb5abb56273fa704577e247a1 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| network-grs.properties | 34 | 34 | resource | e46c7906b8980fff428fe4c1bba91387d00408ca0e3a54a5e54e27c904e8a104 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |
| resources.arsc | 460,348 | 460,348 | resource | 7082e2f0e4144214def881f146f0e1247cafe00381ebf33a50392351bdec92e2 | ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0 |

### 8.6 kotlin（`7` 条目，29,894 字节）

直接子项 7 个：`annotation`、`collections`、`coroutines`、`internal`、`kotlin.kotlin_builtins`、`ranges`、`reflect`（观察，ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0）。

### 8.7 okhttp3（`2` 条目，41,612 字节）

直接子项 1 个：`internal`（观察，ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0）。

### 8.8 org（`1` 条目，34,000 字节）

直接子项 1 个：`cocos2dx`（观察，ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0）。

## 9. 签名（观察）

签名方案：v1、v2；运行时执行状态：not-performed（ev_76d04c2c84e49be7e52e203df235985a96033f36332f2545415bcc2f2ad8e94d / ev_554306b0c886cae423cf6e43090fc70c06d9fbd05047191efab6802f409d537e）。

| posture | 值 | 证据 |
| --- | --- | --- |
| rotation_present | false | ev_76d04c2c84e49be7e52e203df235985a96033f36332f2545415bcc2f2ad8e94d / ev_554306b0c886cae423cf6e43090fc70c06d9fbd05047191efab6802f409d537e |
| schemes_agree_on_signer | true | ev_76d04c2c84e49be7e52e203df235985a96033f36332f2545415bcc2f2ad8e94d / ev_554306b0c886cae423cf6e43090fc70c06d9fbd05047191efab6802f409d537e |
| self_consistent | true | ev_76d04c2c84e49be7e52e203df235985a96033f36332f2545415bcc2f2ad8e94d / ev_554306b0c886cae423cf6e43090fc70c06d9fbd05047191efab6802f409d537e |
| strongest_scheme | v2 | ev_76d04c2c84e49be7e52e203df235985a96033f36332f2545415bcc2f2ad8e94d / ev_554306b0c886cae423cf6e43090fc70c06d9fbd05047191efab6802f409d537e |
| v1_signers_match_block_signers | true | ev_76d04c2c84e49be7e52e203df235985a96033f36332f2545415bcc2f2ad8e94d / ev_554306b0c886cae423cf6e43090fc70c06d9fbd05047191efab6802f409d537e |
| source_stamp_present | false | ev_76d04c2c84e49be7e52e203df235985a96033f36332f2545415bcc2f2ad8e94d / ev_554306b0c886cae423cf6e43090fc70c06d9fbd05047191efab6802f409d537e |
| v1_only | false | ev_76d04c2c84e49be7e52e203df235985a96033f36332f2545415bcc2f2ad8e94d / ev_554306b0c886cae423cf6e43090fc70c06d9fbd05047191efab6802f409d537e |
| signer_change_declared_by_rotation | false | ev_76d04c2c84e49be7e52e203df235985a96033f36332f2545415bcc2f2ad8e94d / ev_554306b0c886cae423cf6e43090fc70c06d9fbd05047191efab6802f409d537e |

### 签名者证书（观察）

| scheme | subject | issuer | SHA-256 | 公钥算法 | 序列号 | 有效期 | 证据 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| v1 | C=cn / ST=gd / L=shenzhen / O=tencent / OU=tencent / CN=tencent | C=cn / ST=gd / L=shenzhen / O=tencent / OU=tencent / CN=tencent | e90191dc5d8003de2d9ac023231c5953950ea654eedffa9b38de7ca23fffbb70 | rsa | 4CA9AB02 | 2010-10-04T10:22:58.000Z → 2035-09-28T10:22:58.000Z | ev_76d04c2c84e49be7e52e203df235985a96033f36332f2545415bcc2f2ad8e94d / ev_554306b0c886cae423cf6e43090fc70c06d9fbd05047191efab6802f409d537e |
| v2 | C=cn / ST=gd / L=shenzhen / O=tencent / OU=tencent / CN=tencent | C=cn / ST=gd / L=shenzhen / O=tencent / OU=tencent / CN=tencent | e90191dc5d8003de2d9ac023231c5953950ea654eedffa9b38de7ca23fffbb70 | rsa | 4CA9AB02 | 2010-10-04T10:22:58.000Z → 2035-09-28T10:22:58.000Z | ev_76d04c2c84e49be7e52e203df235985a96033f36332f2545415bcc2f2ad8e94d / ev_554306b0c886cae423cf6e43090fc70c06d9fbd05047191efab6802f409d537e |

| v1 文件项 | 值 | 证据 |
| --- | --- | --- |
| META-INF/MANIFEST.MF 存在 | true | ev_76d04c2c84e49be7e52e203df235985a96033f36332f2545415bcc2f2ad8e94d |
| block files | META-INF/QQGAMEAN.RSA | ev_76d04c2c84e49be7e52e203df235985a96033f36332f2545415bcc2f2ad8e94d |
| signature files | META-INF/QQGAMEAN.SF | ev_76d04c2c84e49be7e52e203df235985a96033f36332f2545415bcc2f2ad8e94d |
| source stamp present | false | ev_76d04c2c84e49be7e52e203df235985a96033f36332f2545415bcc2f2ad8e94d |

v1 与 v2 签名者证书一致（subject/issuer/指纹相同），且签名自洽（观察，ev_76d04c2c84e49be7e52e203df235985a96033f36332f2545415bcc2f2ad8e94d）。

## 10. 盘点限制与未知

**观察（盘点限制）：**

1. ZIP inventory lists central-directory entries only. Non-entry bytes, including leading bytes before the first entry such as a self-extractor stub, an APK Signing Block before the central directory or a ZIP comment after it, are not occurrences.（ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0）
2. Logical archive names collide under English (en-US) Unicode case folding; a case-insensitive destination cannot store both spellings. This comparison is not a filesystem observation.（ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0）

**未知 / 未覆盖：**

- 运行时行为未验证：签名 `runtime_execution=not-performed`，`package_record.signature_verification=not_performed`（ev_76d04c2c84e49be7e52e203df235985a96033f36332f2545415bcc2f2ad8e94d / ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421）。
- 仅盘点静态容器条目与 manifest，未反编译 DEX 代码、未还原脚本；类数量 9,986 仅为计数（ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421）。
- uses-permission 中的 `android.hardware.*` 字符串语义为 **推断（inferred）**，非断言其为真实权限（ev_f6e7baef66fbbdee5ccc2f6d24aa4781e70a3b3bf5faf0c948eb1322cbf63421）。
