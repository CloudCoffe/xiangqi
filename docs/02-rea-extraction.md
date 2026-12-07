# REA 逆向提取方案 v1

目标 APK: `apk/com.tencent.qqgame.xq_404060022.apk` (198,465,378 字节)
工具: REA (`reverse-engineer-anything` skill), Android 家族工具 + 归档清点工具

## 1. 已确认的静态事实(二进制不得作为证据的唯一来源时需复核)

| 观察 | 值 |
|---|---|
| 包名 | `com.tencent.qqgame.xq` |
| 引擎 | Cocos Creator **3.8.8**, `platform: android`, 启动场景 `db://assets/Login.scene` |
| 设计分辨率 | 640x1136, `exactFitScreen: true` |
| ABI | 仅 `arm64-v8a` (19 个 .so) |
| 条目数 / 解压后体积 | 5172 / 264.9 MB |
| 脚本形态 | 54 个 `.jsc` (加密/编译后的 JS), 2 个 `.js` 插件入口 |
| 资源统计 | json 2742, png 1510, xml 263, bin 226, jpg 92, atlas 86, mp3 70, dex 3 |
| 功能 bundle | 40+ 个 `assets/assets/Bundle-*` (Home/BattleCore/BattleBase/PVE/God/QipuAI/LevelMap/Match/Qualifying/FaCai/Trip/Five/QMZL/FFQ/JZJZ/limitedTimeGame/DecoratePK/... ) |
| 自带 AI 引擎 | `lib/arm64-v8a/libpikafishso.so` (0.72MB) + `assets/pikafish.nnue` (33.5MB) |
| 引擎/反外挂/登录组件 | libcocos.so 28.7MB, libMSDKCore.so, libtersafe.so (反外挂), libGVoice.so (语音), libBugly.so (崩溃) |
| 序列化协议线索 | `assets/assets/jce-schemas-qqchess` (腾讯 JCE), `assets/src/import-map.json` |

以上为归档与配置层的**观察**, 未执行任何代码。详细字段需用 REA `inspect_artifact` / `inspect_android_package` 复核并保留 Evidence ID。

## 2. 提取路线(按依赖排序)

### 2.1 归档清点(R1)
`open_binary` + `inspect_artifact` (`detail: summary`) 建立成员清单与摘要; 用 `inspect_android_package` 取 manifest 声明、权限、DEX 类清单。
产出: `docs/rea/apk-inventory.md` (每类资源数量、体积、用途推断、Evidence ID)。

### 2.2 脚本还原(R2, 最高风险)
Cocos 3.x 的 `.jsc` 是打包后的脚本, 常见为 XXTEA 加密或 zlib 压缩 + 自定义密钥。
- 静态路线: `inspect_android_jni_bindings` 找 JNI 绑定 → `inspect_android_method` 反编译加载类 → 定位读 key 的代码; 密钥常在 `libcocos.so` 或 `assets/src/settings.json` 关联的加密配置中。
- 动态路线(仅在静态不足且有可用安卓运行时/模拟器时): 运行时 hook 取解密后的 JS 字符串。
- 判定: 先只做 **1 个 bundle**(建议 `Bundle-BattleCore`), 3 人日内给出"可读源码"或"不可解密的失败证据"。
- 失败则转黑盒方案: 通过模拟器逐界面截图 + 操作录制, 记录交互流程与规则细节, 逻辑由我们自研实现。

### 2.3 资源与场景还原(R3/R4)
Cocos 3.x 资源以 `import/xx/<uuid>.<ext>` 存储, 配置在 `config.json` / `index.js` 描述 uuid、依赖、图集映射。
- 用 `assets/src/settings.json` 的 `bundleItems` 建立 bundle 依赖图。
- 图集: `.atlas` + `.png` 可直接被 Creator 导入。
- Prefab/场景: `import/*.json` 是序列化节点树, 需按 `__type__` 重建结构 → 输出节点树文档与交互流程图。

### 2.4 功能矩阵(R5)
把原版每个入口标注为:
- **可复刻**: 纯客户端逻辑 (棋盘、规则、本地存档、残局、打谱)
- **需自研替代**: 依赖服务端 (匹配、房间、排行榜、活动配置下发)
- **不可复刻**: 依赖腾讯生态 (QQ/微信登录、支付、好友、MSDK、反外挂)

## 3. 交付物与目录

```
docs/rea/
├─ apk-inventory.md      # 归档清点 + Evidence ID
├─ script-recovery.md    # jsc 解密结论(成功/失败 + 证据)
├─ bundles.md            # 40+ bundle 用途映射
├─ ui-flow.md            # 主界面/对局/结算 节点树与交互流
└─ feature-matrix.md     # 功能分类矩阵
```

## 4. 证据纪律

- 每条结论标注 **观察 / 推断 / 未知**, 并附 REA Evidence ID。
- 静态分析不等于执行; 不得用"应该会"描述运行时行为。
- 未覆盖的范围显式写"未验证", 不用沉默代替否定。