# R3: bundle purpose map

Generated from `assets/src/settings.json`, the R1 inventory summary, and
the APK's packaged member names. `observed` means directly stated by
configuration or packaged names; `inferred` means a static name/dependency
conclusion; `unknown` means the feature is not identifiable from the
available static evidence.

- APK SHA-256: `f1f86c38d3a34e1fe5c7c2d2f8939eb2284c873e3bcfe615e43b3d00a80682c0`
- Inventory Evidence: `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0`
- `settings.json` SHA-256: `72f2f79d3422d857f08355d214ff11b7373265a5802a2833fa297d08bfa8fe69`
- Cocos engine: `3.8.8`
- Launch scene: `db://assets/Login.scene`
- Script packages: `../chunks/bundle.js`
- Coverage: 68 / 68 (100%)

## Bundle table

| # | Bundle | Purpose | Status | Dependencies | Entries | Evidence |
|---:|---|---|---|---|---:|---|
| 1 | `Bundle-BasePvp` | PVP battle base UI and shared resources | inferred | Bundle-Base, Bundle-BattleBase, Bundle-CommIcon, Bundle-ThemeDefault | 259 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 2 | `Bundle-ActivityHigh2` | secondary high-tier activity package | inferred | Bundle-ActivityHigh, Bundle-Base, Bundle-CommIcon, Bundle-Huodone, Bundle-ThemeDefault | 256 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 3 | `Bundle-ActivityHigh` | high-tier activity package | inferred | Bundle-Base, Bundle-CommIcon, Bundle-GetReward, Bundle-Huodone, Bundle-ThemeDefault | 224 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 4 | `Bundle-BattleBase` | shared battle screen and battle resources | inferred | Bundle-Base, Bundle-CommIcon, Bundle-ThemeDefault | 209 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 5 | `Bundle-Trip` | travel-themed event/activity content; exact flow unknown | inferred | Bundle-Base, Bundle-CommIcon, Bundle-GetReward, Bundle-Huodone, Bundle-ThemeDefault | 206 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 6 | `Bundle-God` | God/advanced challenge mode content; exact rules unknown | inferred | Bundle-Base, Bundle-BattleBase, Bundle-CommIcon, Bundle-ThemeDefault | 201 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 7 | `Bundle-Qualifying` | qualifying tournament flow and resources | inferred | Bundle-ActivityHigh, Bundle-Base, Bundle-BattleBase, Bundle-CommIcon, Bundle-GetReward, Bundle-Home, Bundle-Huodone, Bundle-ThemeDefault | 172 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 8 | `Bundle-DecoratePK` | PVP decoration/personalization content | inferred | Bundle-Base, Bundle-BattleBase, Bundle-ThemeDefault | 168 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 9 | `Bundle-QQFive` | additional QQ game-mode package; exact rules unknown | unknown | Bundle-Base, Bundle-BasePvp, Bundle-BattleBase, Bundle-CommIcon, Bundle-Huodone, Bundle-ThemeDefault | 167 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 10 | `Bundle-QipuAI` | game-record/AI analysis UI and resources | inferred | Bundle-Base, Bundle-BattleBase, Bundle-CommIcon, Bundle-Home, Bundle-Huodone, Bundle-ThemeDefault | 157 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 11 | `Bundle-Home` | home screen and home navigation resources | inferred | Bundle-Base, Bundle-CommIcon, Bundle-GetReward, Bundle-Huodone, Bundle-ThemeDefault | 152 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 12 | `Bundle-QMZL` | mode-specific package; expansion of QMZL is unconfirmed | unknown | Bundle-Base, Bundle-BattleBase, Bundle-CommIcon, Bundle-Huodone, Bundle-ThemeDefault | 140 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 13 | `Bundle-FaCai` | FaCai activity/minigame flow | inferred | Bundle-ActivityHigh, Bundle-Base, Bundle-BasePvp, Bundle-ThemeDefault | 126 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 14 | `Bundle-GetReward` | reward claim flow | inferred | Bundle-Base, Bundle-CommIcon, Bundle-Huodone, Bundle-ThemeDefault | 125 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 15 | `Bundle-limitedTimeGame` | time-limited game/event mode | inferred | Bundle-Base, Bundle-CommIcon, Bundle-GetReward, Bundle-Home, Bundle-ThemeDefault | 97 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 16 | `Bundle-BattleCore` | core battle interaction and board presentation | inferred | Bundle-Base, Bundle-BasePvp, Bundle-BattleBase, Bundle-CommIcon, Bundle-GetReward, Bundle-Home, Bundle-Huodone, Bundle-ThemeDefault | 94 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 17 | `Bundle-Match` | matchmaking and match flow | inferred | Bundle-Base, Bundle-BattleBase, Bundle-CommIcon, Bundle-Home, Bundle-Huodone, Bundle-ThemeDefault | 94 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 18 | `Bundle-ActivityYear` | annual activity content | inferred | Bundle-ActivityHigh2, Bundle-Base, Bundle-BattleBase, Bundle-CommIcon, Bundle-Huodone, Bundle-ThemeDefault | 91 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 19 | `Bundle-Huodone` | activity/task completion center | inferred | Bundle-CommIcon, Bundle-ThemeDefault | 91 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 20 | `Bundle-QualifyingAnimation` | qualifying tournament animations | inferred | - | 68 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 21 | `Bundle-ActivityMid` | mid-tier activity content | inferred | Bundle-Base, Bundle-CommIcon, Bundle-GetReward, Bundle-Huodone, Bundle-ThemeDefault | 67 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 22 | `Bundle-Base` | base UI, shared components, and common resources | inferred | Bundle-CommIcon, Bundle-ThemeDefault | 61 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 23 | `Bundle-HonorRoad` | honor progression screen | inferred | Bundle-Home, Bundle-Huodone, Bundle-ThemeDefault | 60 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 24 | `Bundle-FFQ` | FFQ game mode, likely a chess variant; exact rules unknown | inferred | Bundle-Base, Bundle-BasePvp, Bundle-BattleBase, Bundle-CommIcon, Bundle-Home, Bundle-Huodone, Bundle-ThemeDefault | 59 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 25 | `Bundle-PVE` | player-versus-AI battle content | inferred | Bundle-Base, Bundle-BattleBase, Bundle-CommIcon, Bundle-Home, Bundle-Huodone, Bundle-ThemeDefault | 59 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 26 | `Bundle-ActivityLow` | low-tier activity content | inferred | Bundle-CommIcon, Bundle-Huodone, Bundle-ThemeDefault | 53 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 27 | `Bundle-ThemeDefault` | default visual theme | inferred | - | 46 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 28 | `Bundle-JZJZ` | opaque game-mode package; exact rules unknown | unknown | Bundle-Base, Bundle-CommIcon, Bundle-Home, Bundle-Huodone, Bundle-ThemeDefault | 45 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 29 | `Bundle-Team` | team/social team flow | inferred | Bundle-Base, Bundle-CommIcon, Bundle-Huodone, Bundle-ThemeDefault | 45 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 30 | `jce-schemas-qqchess` | QQ Chess JCE binary protocol schemas | observed | - | 43 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 31 | `Bundle-QiJi` | QiJi content package; exact feature unknown | unknown | Bundle-Base, Bundle-BattleBase, Bundle-CommIcon, Bundle-Huodone, Bundle-ThemeDefault | 41 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 32 | `Bundle-hsMatch` | matching submodule; prefix expansion is unconfirmed | unknown | Bundle-Base, Bundle-Huodone, Bundle-ThemeDefault | 41 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 33 | `Bundle-AD` | advertising UI and ad flow | inferred | Bundle-Base, Bundle-CommIcon, Bundle-Huodone, Bundle-ThemeDefault | 39 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 34 | `Bundle-DoLightChess` | lightweight chess variant/content; exact scope unknown | inferred | Bundle-ActivityHigh, Bundle-ActivityMid, Bundle-Base, Bundle-BattleBase, Bundle-CommIcon, Bundle-GetReward, Bundle-Huodone, Bundle-ThemeDefault | 38 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 35 | `Bundle-levelmap` | level map and endgame/stage selection | inferred | Bundle-Base, Bundle-CommIcon, Bundle-Home, Bundle-Huodone, Bundle-ThemeDefault | 38 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 36 | `Bundle-FriendRank` | friend leaderboard | inferred | Bundle-Base, Bundle-CommIcon, Bundle-Home, Bundle-Huodone, Bundle-ThemeDefault | 36 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 37 | `Bundle-CommIcon` | shared icon atlas/resources | inferred | - | 33 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 38 | `Bundle-GameStore` | in-game store and purchase UI | inferred | Bundle-ActivityMid, Bundle-Base, Bundle-BasePvp, Bundle-BattleBase, Bundle-CommIcon, Bundle-Home, Bundle-Huodone, Bundle-ThemeDefault | 30 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 39 | `Bundle-Decorate` | cosmetic decoration/customization flow | inferred | Bundle-ActivityHigh, Bundle-Base, Bundle-CommIcon, Bundle-GetReward, Bundle-Huodone, Bundle-ThemeDefault, Bundle-login | 29 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 40 | `Bundle-TipActivity` | activity tip/banner overlay | inferred | Bundle-Base, Bundle-CommIcon, Bundle-ThemeDefault | 27 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 41 | `Bundle-login` | login/account entry UI and resources | inferred | - | 24 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 42 | `Bundle-guideFFQ` | tutorial/guide for the FFQ mode | inferred | Bundle-ThemeDefault | 21 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 43 | `Bundle-QipuLive` | live game-record viewing resources | inferred | Bundle-Base, Bundle-BattleBase, Bundle-ThemeDefault | 20 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 44 | `Bundle-InvitePK` | invite/friend PVP flow | inferred | Bundle-Base, Bundle-Home, Bundle-Huodone, Bundle-ThemeDefault | 19 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 45 | `Bundle-vip` | VIP/member UI and benefits | inferred | Bundle-Base, Bundle-ThemeDefault | 19 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 46 | `resources` | shared preloaded resource bundle | observed | - | 18 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 47 | `Bundle-MNXQ` | Mini Xiangqi mode; exact scope unknown | inferred | Bundle-Base, Bundle-BasePvp, Bundle-BattleBase, Bundle-CommIcon, Bundle-Home, Bundle-Huodone, Bundle-ThemeDefault | 17 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 48 | `Bundle-Mail` | in-game mail UI and resources | inferred | Bundle-Base, Bundle-Huodone, Bundle-ThemeDefault | 16 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 49 | `Bundle-playerInfo` | player profile/detail screen | inferred | Bundle-Base, Bundle-CommIcon, Bundle-GetReward, Bundle-Home, Bundle-ThemeDefault | 16 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 50 | `Bundle-Hall` | lobby/hall navigation shell | inferred | Bundle-Base, Bundle-ThemeDefault | 14 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 51 | `Bundle-guideJQ` | tutorial/guide for the JQ mode; expansion unconfirmed | inferred | Bundle-Home, Bundle-ThemeDefault | 14 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 52 | `Bundle-FaCaiZone` | FaCai activity zone entry/content | inferred | Bundle-CommIcon, Bundle-Home, Bundle-ThemeDefault | 13 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 53 | `Bundle-ExercisePvp` | practice PVP flow | inferred | Bundle-Base, Bundle-BasePvp, Bundle-BattleBase, Bundle-CommIcon, Bundle-Home, Bundle-ThemeDefault | 12 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 54 | `Bundle-Preload` | preload manifest/resources | inferred | Bundle-ThemeDefault | 12 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 55 | `Bundle-league` | league competition flow | inferred | Bundle-Base, Bundle-ThemeDefault | 12 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 56 | `jce-schemas-wxfive` | WeChat/partner five-game JCE binary protocol schemas | inferred | - | 11 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 57 | `Bundle-FaCaiGuide` | tutorial/guide for FaCai activity | inferred | Bundle-ActivityHigh, Bundle-ThemeDefault | 10 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 58 | `Bundle-bag` | inventory/backpack UI | inferred | Bundle-CommIcon, Bundle-ThemeDefault | 10 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 59 | `Bundle-RedBagActivity` | red-packet/event activity flow | inferred | Bundle-ActivityHigh2, Bundle-Base, Bundle-Huodone, Bundle-ThemeDefault | 9 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 60 | `Bundle-achievement` | achievement progression UI | inferred | Bundle-ThemeDefault | 9 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 61 | `Bundle-self` | own-profile/account screen | inferred | Bundle-Base, Bundle-ThemeDefault | 9 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 62 | `Bundle-share` | share/call-to-action flow | inferred | Bundle-Base, Bundle-ThemeDefault | 8 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 63 | `main` | launch scene and main preloaded resources | observed | resources | 4 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 64 | `scripts` | main script bundle and JCE schema payloads | observed | - | 4 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 65 | `Bundle-Health` | health related package; exact product purpose unknown | unknown | Bundle-Home, Bundle-ThemeDefault | 3 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 66 | `Bundle-RankList` | ranking list UI and data presentation | inferred | Bundle-Base, Bundle-CommIcon, Bundle-ThemeDefault | 3 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 67 | `internal` | Cocos internal runtime resources | observed | - | 3 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |
| 68 | `multiCommon` | multi-game shared common resources | inferred | - | 3 | `ev_61a2e83d9e67fbe54ce7aed043caafab726f02ba8af287131bffab25d8eecfb0` |

## Observed configuration facts

- All 68 `bundleItems` are present in `settings.json`; their declared
  dependencies are reproduced in `tools/rea/evidence/bundle-purpose-map.json`.
- `resources` and `main` set `preload=true`; the remaining inventory
  bundles do not set preload in the shipped settings.
- The settings declare script package `../chunks/bundle.js`; the
  `scripts` bundle contains `index.jsc` and the two JCE schema binaries.

R3 covers every inventory bundle, including explicit unknowns; no
unknown is silently treated as a known feature.
