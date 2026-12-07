# 天天象棋 单机复刻 — 架构设计 v1

版本: v1.0 (2026-12-07) · 作者: 架构师-黑崎一护 · 状态: 待评审
目标产物: 架构方案 + 开发框架 + 任务拆解 + REA 提取路线

---

## 1. 需求理解

1. 以 REA 逆向原版 APK (`com.tencent.qqgame.xq`, Cocos Creator 3.8.8 + TypeScript) 为依据, 复刻其功能形态。
2. 一期只开放**单机玩法**: 人机对战(分级 AI)、残局/闯关、打谱复盘、本地存档与悔棋、音效与设置。
3. 联机玩法**保留但不开放**: 一期只落地协议与接口契约, 不写服务端、不出入口。
4. 后续可能追加其它玩法, 因此框架必须支持"按 bundle 增量接入玩法", 而不是一次性写死。
5. 交付物: 可运行工程骨架 + 架构/开发文档 + 单机闭环构建(Android + Web-mobile) + 测试报告。

## 2. 关键假设与待确认项

### 假设(不成立会改变方案, 已标注影响)

| 编号 | 假设 | 若不成立的影响 |
|---|---|---|
| A1 | 复刻改用 Cocos Creator 3.8.8 + TypeScript, 与原包一致 | 换技术栈 = 原包 Prefab/图集/Spine 全部不可复用, 前端工期 ×2 |
| A2 | 一期 AI 用原包自带的 Pikafish (NNUE 33.5MB) 桥接 | 自研 AI 至少 +5 人日且棋力明显更弱 |
| A3 | 一期只出 Android + Web-mobile 两个目标平台 | 每多一个平台 +1.5 人日(打包/适配) |
| A4 | 单机数据全本地 (localStorage/IndexedDB), 不做账号体系 | 引入账号 = 必须有服务端, 一期范围失效 |
| A5 | 原包美术/音效仅作内部对照与自用 | 公开发布前必须替换素材并去商标, 追加 5-10 人日 |

### 待确认(按影响排序, 最多 5 个)

- Q1 单机首版是否就锁定「人机 + 残局 + 打谱」三块, 其余模式全部延后?
- Q2 联机二期是否接受**服务端权威裁决**(推荐), 是否需要断线重连与观战?
- Q3 团队是否固定为 前端 1 + 后端 1 + 测试 1, 是否需要补美术?
- Q4 单机 MVP 的目标日期是哪天? 决定残局/打谱是否砍到二期。
- Q5 是否需要公开发布/上架? 决定素材替换与商标清理何时投入。

## 3. 架构方案

### 3.1 推荐方案: 单一客户端 + 纯逻辑内核分层(单工程, 无服务端)

一期没有网络需求, 所以**不上服务端、不上微服务、不上自研引擎**。工程是一个 Cocos Creator 工程 + 三层纯 TS 逻辑库, 逻辑库不依赖任何渲染 API。

```mermaid
graph TD
    APP["app-boot 启动/场景流/分包加载"] --> UI["ui-shell 主菜单/设置/结算"]
    APP --> BOARD["ui-board 棋盘渲染/走子交互"]
    BOARD --> CORE["xq-core 规则内核(纯 TS)"]
    UI --> BOARD
    UI --> DATA["xq-data 存档/棋谱/配置"]
    BOARD --> AI["xq-ai Pikafish 桥 + 难度"]
    AI --> CORE
    DATA --> CORE
    NET["xq-net 联机(二期, 空实现)"] -.->|只依赖 core 类型| CORE
    REA["REA 资产管线 tools/rea"] --> RES["client/assets/res + 图集/音频"]
    RES --> BOARD
```

依赖方向单向: `xq-core` ← `xq-ai`/`xq-data` ← `ui-board` ← `ui-shell` ← `app-boot`。`xq-net` 只依赖 `xq-core` 的类型,**禁止反向依赖**, 无循环。

### 3.2 每个组件"不用它会怎样"

| 组件 | 不用它会怎样 |
|---|---|
| Cocos Creator 3.8.8 | 原包的场景/Prefab/图集/Spine/字体/音频无法导入, 所有 UI 要从零重画, 复刻工期至少翻倍 |
| 独立 `xq-core` 规则内核 | 单机一份、联机服务端再写一份, 两套规则必然不一致(判和/长将细节), 联机上线即出 bug |
| Pikafish 桥接 | 需自研搜索 + 评估函数, +5 人日且棋力弱, 单机体验达不到原版水平 |
| 本地存档层 `xq-data` | 存档格式散落在 UI 代码里, 一旦加字段就洗掉玩家存档 |
| 分包 bundle 加载 | 全量资源一次性加载, 首包过大, 冷启动超标 |
| 服务端 | 一期单机无此需求, 提前建 = 纯成本 |

### 3.3 备选方案: 纯 Web (Vite + Vue3 + Canvas2D + 同款 TS 内核)

- 优点: 迭代与自动化测试最快, 部署简单, 无 Cocos 构建链包袱。
- 缺点: 原包资源零复用, 棋盘动画/Spine/粒子要自己实现, 1:1 观感做不到。
- 取舍: 只有在"3 周内要能玩的 demo 且不要求还原观感"时才选它。

### 3.4 关键量化指标(非功能)

| 指标 | 目标值 | 验收方式 |
|---|---|---|
| 冷启动到主菜单 | ≤ 3s (中端 Android 机) | 真机 10 次取 P90 |
| 对局帧率 | ≥ 50 FPS, 单帧逻辑 < 16ms | 真机 profiler |
| AI 首步响应 | 新手档 ≤ 300ms, 最高档 ≤ 3s | 固定局面 20 次取 P99 |
| 规则内核单次全量走法生成 | ≤ 1ms (桌面 Node) | vitest benchmark |
| perft 正确性 | perft(1..4) 与基准完全一致 | CI 断言 |
| 首包体积 | Web 首屏资源 ≤ 15MB | 构建产物统计 |
| APK 体积 | ≤ 60MB (NNUE 33MB 走独立可选下载) | 构建产物统计 |
| 存档体积/写入耗时 | < 200KB/局, 写入 ≤ 50ms | 单测 + 真机 |
| 离线可用性 | 100% 单机功能无网络可用, 不申请网络权限 | APK 权限检查 |
| 内存峰值 | ≤ 400MB | 真机 profiler |

## 4. 模块清单

| 模块 | 职责 | 依赖 | 归属 |
|---|---|---|---|
| `xq-core` | 棋盘/棋子模型, 走法生成, 将军与合法性, 胜负与和棋判定, 中文记谱, FEN | 无 | 后端 |
| `xq-ai` | Pikafish UCI 桥接, 难度分档, AI 走法二次合法性校验 | xq-core | 后端 |
| `xq-data` | 存档/棋谱/设置的读写与版本迁移, 残局关卡数据 | xq-core | 后端 |
| `ui-board` | 棋盘与棋子渲染, 选子/落子/提示/动画, 坐标与翻转 | xq-core | 前端 |
| `ui-shell` | 主菜单, 模式入口, 设置, 结算页, 复盘页 | ui-board, xq-data | 前端 |
| `app-boot` | 启动流程, 场景流, bundle 加载, 资源定位, 日志与崩溃文件 | 全部 | 前端 |
| `xq-net` (二期) | 房间/同步/重连/观战, 服务端权威校验 | xq-core 类型 | 后端 |
| `tools/rea` | APK 清点, jsc 解密, 资源与场景提取, 功能矩阵产出 | 无 | 后端 |

## 5. 目录结构与核心接口

```
xiangqi/
├─ apk/                          # 原包, 不入库(.gitignore)
├─ docs/                         # 本套文档
├─ tools/rea/                    # 提取脚本 + 产物清单(线索与 Evidence ID)
├─ client/                       # Cocos Creator 3.8.8 工程根
│  ├─ assets/
│  │  ├─ scenes/       Login.scene / Home.scene / Battle.scene
│  │  ├─ prefabs/      Board / Piece / Hud / Dialog
│  │  ├─ scripts/
│  │  │  ├─ core/      xq-core (纯 TS, 无 cc 依赖)
│  │  │  ├─ ai/        xq-ai
│  │  │  ├─ data/      xq-data
│  │  │  ├─ ui/        ui-board / ui-shell
│  │  │  ├─ app/       app-boot
│  │  │  └─ net/       xq-net (空实现)
│  │  └─ res/          √ 由 REA 提取或自研替换的图集/音频/字体
│  └─ settings/  package.json  tsconfig.json
└─ tests/                        # vitest: 规则/perft/存档/回放
```

核心接口(冻结到 v1, 变更需架构确认):

```ts
// ---- xq-core ----
export type Side = 0 | 1;                       // 0 红 1 黑
export type PieceKind = 'K'|'A'|'B'|'N'|'R'|'C'|'P';
export interface Piece { id: number; kind: PieceKind; side: Side; sq: number } // sq: 0..89, 0 = 黑方底线左侧
export interface Position { pieces: Piece[]; side: Side; ply: number; halfmoveClock: number; fen: string }
export interface Move { from: number; to: number; capture?: number }
export type EndReason = 'checkmate'|'stalemate'|'perpetual'|'sixty'|'repetition'|'resign'|'timeout';
export interface GameResult { type: 'none'|'win'|'draw'; winner?: Side; reason?: EndReason }

export interface RuleEngine {
  initial(): Position;
  legalMoves(p: Position, from?: number): Move[];
  apply(p: Position, m: Move): Position;              // 纯函数, 不修改入参
  isInCheck(p: Position, side: Side): boolean;
  result(p: Position, history: string[]): GameResult; // history: 每步后的 FEN, 用于长将/重复
  toChinese(m: Move, before: Position): string;       // "炮二平五"
  toFen(p: Position): string;
  fromFen(fen: string): Position;
}

// ---- xq-ai ----
export interface AiOptions { level: 1|2|3|4|5; timeMs: number; signal?: AbortSignal }
export interface AiEngine { init(): Promise<void>; bestMove(p: Position, o: AiOptions): Promise<Move>; dispose(): void }

// ---- xq-data ----
export interface SaveMeta { id: string; title: string; updatedAt: number; side: Side; ply: number }
export interface SaveGame { version: 1; id: string; mode: 'pve'|'endgame'|'replay'; level?: number; position: Position; moves: Move[]; elapsedMs: number; createdAt: number }
export interface SaveStore { list(): SaveMeta[]; load(id: string): SaveGame|null; save(g: SaveGame): boolean; remove(id: string): void; latest(): SaveGame|null }
export interface Replay { load(rec: SaveGame): void; step(n: number): Position; total(): number; next(): Position|null; prev(): Position|null }

// ---- 会话(对局门面, 前端只认这一个) ----
export interface GameSession {
  start(cfg: { mode: 'pve'|'endgame'; level?: number; endgameId?: string }): void;
  play(m: Move): { ok: boolean; result: GameResult; fen: string };
  undo(n?: number): boolean;
  resign(): GameResult;
  snapshot(): SaveGame;
}

// ---- xq-net (二期, 本期只留签名与空实现) ----
export interface OnlineSession { join(room: string): Promise<void>; sendMove(m: Move): void; onRemoteMove(cb: (m: Move) => void): void; leave(): void }
```

## 6. 技术选型

| 选型 | 理由 | 备选 | 风险 |
|---|---|---|---|
| Cocos Creator 3.8.8 + TS | 与原包同版本, 资源与序列化格式可直接复用 | 纯 Web(Vite+Vue3) | Creator 构建链对 tsconfig path alias 支持有限 |
| TypeScript 纯逻辑内核 | 客户端与服务端(二期)共用一份规则, 可 vitest 单测 | C++/WASM 内核 | TS 性能低于原生, 深搜需靠 Pikafish |
| Pikafish (NNUE) | 原包自带权重, 棋力强, 零训练成本 | 自研 alpha-beta | **GPLv3**: 随包分发有传染性, 见风险 R3 |
| 本地 localStorage/IndexedDB | 数据量小, 无原生依赖 | SQLite | 大棋谱库会超配额(>5MB 需 IndexedDB) |
| vitest + perft 对拍 | 规则正确性可被机器证明, 不靠人工试 | 手工点测 | 需权威 perft 基准值 |
| 二期服务端 Node(NestJS)+Postgres | 与 TS 内核同语言, 可直接复用规则库做权威裁决 | Go | 本期不投入 |

## 7. 任务拆解

见 `docs/03-tasks.md`(粒度 0.5-3 人日, 每个任务带验收标准与依赖)。

## 8. 风险与演进路径

### 风险

| 编号 | 风险 | 概率 | 影响 | 应对 |
|---|---|---|---|---|
| R1 | `.jsc` 脚本加密, 密钥在原生侧, 可能无法静态解密 | 中高 | 逻辑只能黑盒推断, 工期 +30% | 先做 R2 任务验证可行性; 失败则转"行为黑盒复刻 + 自研实现" |
| R2 | 依赖腾讯生态的功能不可复刻 (登录/支付/好友/排行榜/活动配置下发) | 高 | 原版功能矩阵里约 40% 需自研替代或放弃 | 用功能矩阵明确分类, 一期只做单机可复刻部分 |
| R3 | Pikafish 为 GPLv3, 随 APK 分发有传染风险 | 高 | 公开发布受阻 | 内部/自用不受影响; 对外发布前评估: 独立进程调用、替换为自研引擎或走合规方案 |
| R4 | 原包美术/音效/商标版权属腾讯 | 高 | 无法公开分发 | 一期自用; 发布前替换素材 |
| R5 | 范围蔓延: 原包 40+ bundle 的活动系统 | 高 | 永远做不完 | 白名单推进, 每期只批一个玩法 |
| R6 | 单一 TS 源码被客户端与 Node 共用, 构建链可能不认 path alias | 中 | 返工 1-2 人日 | P1 任务里第一天验证, 不通则构建期复制 dist |

### 演进路径

1. **M1 单机最小闭环**(本期): 启动 → 主菜单 → 人机一局 → 合法走子 → 判定胜负 → 存档/悔棋 → 结算 → 返回。
2. **M2 单机补全**: 残局闯关、打谱复盘、难度分档、音效设置、本地成就。
3. **M3 加固**: perft 回归、低端机性能、崩溃文件、无网权限收紧、APK 打包。
4. **M4 联机**(不在本期): 服务端权威裁决 + 房间/匹配 + 断线重连; 客户端只换 `OnlineSession` 实现。
5. **M5 玩法扩展**: 揭棋/翻翻棋/限时玩法等, 按 bundle 增量接入, 不改内核。

### 一期明确不做的

账号/登录、支付、社交分享、运营活动、广告、排行榜服务端、iOS/小程序、观战。