# AGENTS.md — Dota 2 Roguelike 开发指南（给 AI 助手 / 新会话）

> 本文件位于仓库根目录，会被 DeepSeek Harness 当成本工作区的自动指令加载。
> 新会话请先读本文件；玩法与用户向说明见 [README.md](README.md)，历史记录/踩坑见 [STATUS.md](STATUS.md)。

## 0. 一句话

**Dota 2 自定义游戏（类吸血鬼幸存者动作肉鸽，单人 MVP）**：TypeScript（tstl → Lua VScript）+ Panorama HUD，
使用 Dota 2 Workshop Tools 运行。仓库：<https://github.com/ylzf0000/Dota2_Roguelike>（public，`main`）。

## 1. 用户已确认的设计方向（不要擅自改）

- 玩法：**类幸存者俯视角动作肉鸽**（自动攻击 + 波次刷怪 + 升级三选一 + 满级进化 + Boss）。
- 第一版：**单人**（联机以后再说）。
- 美术：**原生 Dota 英雄 / 单位 / 特效**（不引入原创模型/贴图）。
- 成长：**数值强化 + 技能进化**（每个强化 5 级，满级触发进化）。
- 沟通语言：**中文**。
- 用户希望后续在新会话里以本目录为工作区继续；**任何重要状态/决定/踩坑都要写进本目录的文档**（本文件 / STATUS.md / README.md）。

## 2. 环境事实（本机）

| 项 | 值 |
| --- | --- |
| 工程/仓库 | `D:\Github\Dota2_Roguelike`（addon 名 `dota_roguelike`，地图 `rogue_arena`） |
| Dota 2 安装 | `D:\SteamLibrary\steamapps\common\dota 2 beta`（C 盘那个 `C:\Program Files (x86)\Steam\...\dota 2 beta` 是残缺目录，**别用**） |
| 关键程序 | `...\dota 2 beta\game\bin\win64\{dota2.exe, resourcecompiler.exe, vconsole2.exe, dmxconvert.exe}` |
| Node / npm | Node v22.14.0（要求 ≥18）/ npm 11.15.0 |
| MCP 仓库 | `D:\Github\Dota2_Workshop_MCP`（已 `npm install` + `npm run build`，入口 `dist\index.js`） |
| 本机 Dota 2 的 addon 目录 | `...\game\dota_addons\dota_roguelike` 与 `...\content\dota_addons\dota_roguelike` |
| 工程内 `game/`、`content/` | 指向上面两个 addon 目录的 **junction**（`scripts/install.js` 创建） |
| DSH MCP 配置 | `C:\Users\84978\.dsh\profiles\desktop\cordis.patch.yml`（末尾 `- insert: mcp-dota2-workshop`，`serverName: dota2`，`env.DOTA2_PATH`、`env.DOTA2_ADDON_DIR: D:\Github\Dota2_Roguelike`） |
| Dota 2 日志/截图 | 控制台经 VConsole 端口 `29000`；游戏内截图目录 `...\game\dota\screenshots` |

### MCP 工具（`mcp__dota2__*`）常用
`dota_doctor`、`addon_build`、`addon_launch_custom_game {map:"rogue_arena"}`、`dota_restart_game {map:"rogue_arena"}`、
`dota_reload_scripts {build:false}`、`dota_status`、`dota_debug_dump {section:"state"}`、
`dota_lua_eval {code:"..."}`、`dota_read_console_log {grep:"roguelike"}`、`dota_screenshot {method:"window"}`、
`dota_click {nx, ny}`、`dota_focus_window`。
（还有 `lua_api_search`/`lua_api_get`/`docs_search`/`base_kv_entry`/`vpk_find`/`map_*`/`scaffold_*` 等 100+ 工具。）

### 对 MCP 源码做过的本地修补（MCP 更新/重装后需要重新应用并重新 build）
1. `D:\Github\Dota2_Workshop_MCP\src\dota\process.ts`：`run()` 里 Windows 下 spawn `.cmd/.bat`（`npm.cmd`）需 `shell: true`，否则 Node 22 报 `EINVAL`（`addon_build` 失效）。
2. `D:\Github\Dota2_Workshop_MCP\src\dota\launch.ts`：启动参数加 `-disable_stall_monitor`（见踩坑）。
- 这两处已编译进 `dist/`，MCP node 进程已重启并重连过。改完 MCP 源码要 `npm run build` 并重启其 node 进程（杀进程后 DSH 的 MCP client 会自动重连）。

## 3. 当前状态（MVP 已完成并验证）

**功能完整**：开局强制 Sniper → 传送到地图中心 → 自动攻击 → 2s 间隔刷怪 → 每 15s 下一波 → 每 5 波 Boss
→ 击杀得经验（自建等级，不依赖原生 Dota 等级）→ 升级弹三选一卡牌 → 点选应用 modifier → 满级进化
→ 死亡结算面板 → 点"再来一局"重开。HUD 顶栏（波次/击杀/等级/XP/时间）、波次/BOSS 横幅、镜头锁英雄。

**已实测通过**（MCP 驱动，窗口截图/日志确认）：
- `dota_doctor` 全 OK、`addon_build` OK、游戏进入 `state=10`（IN_PROGRESS）且 DebugSDK attached。
- 自动试玩（不操作移动，按优先级选卡）打到 **wave 11 / level 10 / 98 杀**后阵亡；wave 5、wave 10 的 Boss 正常刷出并被击杀。
- 三选一卡牌 UI（3 张、稀有度边框、Lv.x→x+1/max、描述、进化标记）截图确认；用 `dota_click` 点中卡/左卡都成功触发选卡。
- 升级 modifier 生效：鹰眼让攻击距离 550→630；体魄让 maxHP 580→700；splash/attackspeed/crit 均可叠层。
- "再来一局"按钮（`nx=0.5, ny=0.562`）点击成功：清空升级、回第 1 波、满血、英雄回中心。
- 镜头锁定生效（英雄在屏幕中央）。
- 随机选卡（regen/burn 等弱卡）+ 不操作移动会较早死（wave 4 左右）——属于选卡/走位差异，不是 bug。

**尚未做**（路线图）：更多主动技能/冲刺、波间商店/遗物、更多敌人与强化、音效、存档解锁、联机；
隐藏原生击杀信息；更细的数值平衡。

## 4. 代码地图

| 路径 | 说明 |
| --- | --- |
| `src/vscripts/GameMode.ts` | 主循环：configure/StartGame/onTick/刷怪/Boss/XP/发牌/选卡/死亡/OnRestart/Reload |
| `src/vscripts/roguelike/upgrades.ts` | 12 个升级定义（id/name/desc/maxLevel/rarity/modifier），描述会发给客户端 |
| `src/vscripts/modifiers/rogue_modifiers.ts` | 所有 `@registerModifier`：属性 buff、暴击、吸血、分裂、连锁闪电、灼烧、`modifier_rogue_creep`（怪物缩放）、`modifier_rogue_base`（开局基础 buff） |
| `src/vscripts/addon_game_mode.ts` | 入口：`Activate/Precache` 挂载 + DebugSDK `pcall(require,"mcp_debug")` |
| `src/vscripts/mcp_debug.lua` | MCP DebugSDK（注册 mcp_ping/state/dump/eval/assert/... 控制台命令）；`scripts/copy-debug.js` 会在 build 时复制到 `game/scripts/vscripts/` |
| `src/vscripts/lib/` | 模板自带：`dota_ts_adapter.ts`（registerAbility/registerModifier）、`timers.d.ts/.lua`、`tstl-utils.ts`（@reloadable） |
| `src/common/events.d.ts` | 自定义事件（rogue_offer/rogue_offer_clear/rogue_pick/rogue_restart）与 net table `rogue_hud.state` 的类型 |
| `src/panorama/hud.ts` | HUD 客户端逻辑（tsc 编到 `content/panorama/scripts/custom_game/hud.js`），含隐藏原生 HUD、镜头锁定、卡牌/结算/顶栏渲染 |
| `content/panorama/layout/custom_game/hud.xml` | HUD 布局（顶栏/横幅/OfferOverlay/GameOverOverlay） |
| `content/panorama/styles/custom_game/hud.css` | HUD 样式 |
| `content/panorama/layout/custom_game/custom_ui_manifest.xml` | 自定义 UI 入口（manifest.js + hud.xml） |
| `content/maps/rogue_arena.vmap` | 地图源文件（从官方 `addon_template/maps/template_map.vmap` 克隆；平坦 64×64 瓦片，世界 ±8192，中心 0,0） |
| `game/scripts/custom_net_tables.txt` | **必须**（KV3 文本）声明 `rogue_hud`，否则 `SetTableValue` 报错 |
| `game/scripts/npc/…` | `npc_abilities_custom.txt`（当前为空）；`heroes/meepo.kv` 模板遗留 |
| `game/addoninfo.txt` | 地图登记（`rogue_arena`，MaxPlayers 10） |
| `scripts/` | 模板 install/launch/utils（`utils.js` 已优先 `DOTA2_PATH`）+ 新增 `copy-debug.js` |
| `.github/workflows/ci.yml` | 模板 CI（ubuntu npm ci + build） |

## 5. 数值 / 规则（当前版本）

- **英雄**：`npc_dota_hero_sniper`，开局 `FindClearSpaceForUnit(hero, Vector(0,0,0))`；`modifier_rogue_base` = +15 攻击 / +2 护甲 / +3 回血/秒。
- **禁用原生等级**：`GetGameModeEntity():SetCustomXPRequiredToReachNextLevel(全部 999999999)` + `SetUseCustomHeroLevels(true)`；自建 XP。
- **经验**：击杀普通 +1、gnoll +2、Boss +15+wave；`xpNeed(level) = 3 + level*2`；升级治疗 10% maxHP；选卡治疗 10% maxHP。
- **波次**：`WAVE_DURATION=15s`，`SPAWN_INTERVAL=2s`，`SPAWN_GRACE=3s`（每波前 3s 不刷），每次刷 `1 + floor(wave/4)`（上限 6，总存活上限 `MAX_ALIVE=45`），`BOSS_EVERY=5`。
  - Boss 轮换：`(wave/5) % 3` → 1: `npc_dota_neutral_centaur_khan`；2: `dark_troll_warlord`；0: `polar_furbolg_champion`；模型 `SetModelScale(1.6)`；缩放 stack = `wave + 2`。
- **敌人**：近战 `npc_dota_creep_badguys_melee`；wave≥3 有概率 `npc_dota_creep_badguys_ranged`（r≤58 时）；wave≥6 有 18% `npc_dota_neutral_gnoll_assassin`。
- **`modifier_rogue_creep`（stack=wave，Boss=wave+2）**：血量% = `(stack-1)*8 - 89`；伤害% = `(stack-1)*7 - 65`。（wave1 近战约 60 HP）
- **敌人移动**：生成时 `ExecuteOrderFromTable({OrderType: UnitOrder.MOVE_TO_POSITION, Position: heroPos})`；每秒对距离 >650 的敌人重新下达；到位后自动攻击。
- **自动攻击**：`GameMode.onTick` 每 0.3s：若 `!hero.IsAttacking() && !hero.IsMoving()`，在 `hero.Script_GetAttackRange()+150` 内找最近存活敌人发 `ATTACK_TARGET`。
- **选卡冻结**：`offering=true` 时 onTick 直接 return（暂停计时/刷新/波次），并给存活敌人加 `modifier_stunned` 600s；选完移除。
- **12 个升级（上限 5 级，满级进化）**：
  巨力 +12 攻/级（进化 +30）；迅捷 +20 攻速/级（进化 +40）；疾风 +20 移速/级（进化 +40）；体魄 +120 血/级（进化 +8 回血/秒）；
  再生 +4 回血/级（进化 +5）；铁甲 +3 甲/级（进化 +10 甲 +15% 魔抗）；鹰眼 +80 射程/级（进化 +150）；致命 +8% 暴击/级，200%→满级 300%；
  嗜血 5% 吸血/级（满级再 +5% 且每次攻击回 1% maxHP）；分裂 25% 溅射 250 范围/级（满级 400 范围 +15%）；
  连锁闪电 每 4 次攻击电 2 目标 60+35/级（满级 4 目标 +50%）；灼烧 3 秒 16/秒/级（满级 5 秒 +50%）。
- **HUD net table** `rogue_hud.state = {wave,kills,level,xp,xpNeed,alive,boss,gameOver,time}`；事件见 `events.d.ts`。
  隐藏原生 UI 用的是 `GameUI.SetDefaultUIEnabled(数值ID, false)`（0,1,2,3,4,5,6,7,8,9,10,11,12,13,18,19,20,21,22,23,25,27,28,29,31）。

## 6. 工作流程（照着做）

1. 改代码：`src/…`（TS）或 `content/panorama/layout/styles`（XML/CSS）。
2. 编译：`mcp__dota2__addon_build`（= `npm run build`：tsc panorama + tstl vscripts + copy-debug）。
3. 热重载 Lua（仅函数体/数值改动）：`mcp__dota2__dota_reload_scripts {build:false}`；KV/结构/新文件变化 → `mcp__dota2__dota_restart_game {map:"rogue_arena"}`。
4. 首次启动或重启：`mcp__dota2__addon_launch_custom_game {map:"rogue_arena"}`（启动参数已含 `-disable_stall_monitor`），等待 40–90s，`dota_status` 应显示 `debugSdk: attached`、`state: 10`。
5. 调试（DebugSDK 已附加）：
   - `dota_debug_dump {section:"state"}` 看 gameTime/state/玩家。
   - `dota_lua_eval` **片段要短**（太长会被引擎丢弃，日志 `Command too long... ignoring!`）。常用：
     - 看状态：`local a=GameRules.Addon return {off=a.offering,l=a.level,k=a.kills,w=a.wave,hp=a.hero:GetHealth(),go=a.gameOver,t=a.runTime,n=#a.enemies,b=a.bossActive,xp=a.xp,p=a.pendingOffers}`
     - 自动选卡（测试用）：`local a=GameRules.Addon if a.offering then a:OnPick(a.offeredIds[1]) return 'pick:'..a.offeredIds[1] end return 'none'`
     - 直接重开：`GameRules.Addon:OnRestart()`
     - 注意 Lua 用冒号：`GameRules:State_Get()`（不是 `GameRules.State_Get()`）。
   - 日志：`dota_read_console_log {grep:"roguelike"}`（服务端 `print` 以 `[roguelike]` 前缀出现）。
   - 截图：`dota_screenshot {method:"window"}`（真屏幕像素）；偶发 `Maximum call stack size exceeded` 时改用 PowerShell `CopyFromScreen` 截窗口区域（窗口 rect 一般 `(959,435)` 大小 `1922x1256`）存 PNG 再用 read_image 看。
6. 提交：`git add -A; git commit -m "..."; git push`（remote `origin` = <https://github.com/ylzf0000/Dota2_Roguelike.git>，main 已绑定；凭据在 Windows 凭据管理器）。
   - **网络提示（2026-12-18 实测）**：本机直连 `github.com:443` 不通（Connect Timeout）；用本地代理端口 7897 可以：
     `git -c http.proxy=http://127.0.0.1:7897 push`（`ls-remote` 同理）。`api.github.com` 走 Node fetch（`NODE_TLS_REJECT_UNAUTHORIZED=0`）可用。若代理没开就换端口/让用户开代理。
   - 每次大改动后更新 `STATUS.md`（必要时本文件）。

### 窗口焦点 / 点击（本机坑）
- DSH 的 Harness GUI 是全屏在前时，MCP 的 `dota_focus_window`/`dota_click`/`dota_screenshot` 可能拍到/点到 GUI；Dota 窗口还可能被引擎隐藏（`IsWindowVisible=false`，style 缺 `WS_VISIBLE`）。
- 可靠的置前办法（PowerShell）：枚举该 pid 下 class=`SDL_app` title=`Dota 2` 的窗口 → `SetWindowLong(GWL_STYLE, style | 0x10000000)` → `SetWindowPos(HWND_TOPMOST, SWP_SHOWWINDOW)` → `ShowWindow(9)` → `AttachThreadInput`(前台线程/目标线程) → `BringWindowToTop` + `SetForegroundWindow` + `SwitchToThisWindow`；然后 `GetForegroundWindow()` 确认是它。之后用 `dota_click {focus:false}` 或先截图确认。
- 客户端坐标：窗口 `1922x1256` 位于 `(959,435)`，client `1900x1200` 原点 `(970,480)`。卡牌中心：中间卡 `nx=0.5, ny=0.52`，左卡 `nx≈0.331`，右卡 `nx≈0.669`；死亡面板"再来一局"按钮 `nx=0.5, ny≈0.562`。

## 7. 踩坑记录（重要）

- **Stall Detected**：首次加载地图慢时引擎 watch dog 弹隐藏模态框卡住客户端渲染线程（服务器仍在跑 → 游戏时间在走但窗口隐藏/截图黑/`jpeg` 无输出）。`dota_dismiss_dialog` 无效。已用 `-disable_stall_monitor` 解决（MCP 的 launch.ts 已加）。
- **视野限制**：`ExecuteOrderFromTable` 的 `ATTACK_TARGET` 在目标超出我方视野时被拒（`Target can't be seen by the unit's team.`），改用 `MOVE_TO_POSITION`。
- **tstl + require**：`declare function require(module: string)` 会被编成 `require(nil, "...")` → 必须 `declare function require(this: void, module: string): unknown;` + `pcall(require, "mcp_debug")`。若再次 `addon_attach_debug_sdk`，检查这两行没被写坏。
- **net table 声明**：`game/scripts/custom_net_tables.txt`（KV3 文本），否则 `Unknown custom nettable`。
- **modifier 注册**：`GameMode.ts` 顶部需 `import "./modifiers/rogue_modifiers";`（side-effect）才会 `registerModifier`/`LinkLuaModifier`。`script_reload` 后若 `AddNewModifier` 立刻返回 nil，等一帧/重试（注册可能有帧延迟）。
- **脚本重载**：`GameRules.Addon` 实例状态在 `script_reload` 后保留；新字段要防 nil（用 `?? 0` 或重启游戏）。
- **find-steam-app** 会选错 C 盘残缺安装：`scripts/utils.js` 已优先 `DOTA2_PATH`。
- **`mcp_eval` 命令长**会被引擎丢弃；拆短。
- **`jpeg`/游戏内截图**：正常渲染时也无新文件时，用窗口截图或 PowerShell `CopyFromScreen`。
- **Dota 工具缓存** `game/tools_thumbnail_cache.sqlite3*` 已在 `.gitignore` 忽略。
- **`content/`、`game/` 是 junction**：git 会穿透为普通文件跟踪；`game/scripts/vscripts/**.lua` 与 `content/panorama/scripts/custom_game/**.js` 是编译产物已忽略；`content/maps/rogue_arena.vmap`、addoninfo、npc、hud xml/css 等源文件入库。
- **CI**：`.github/workflows/ci.yml` 用 Node 18 `npm ci --ignore-scripts` + `npm run build`（在 ubuntu 上 `game/` 是普通目录，copy-debug 会拷 mcp_debug.lua）。

## 8. 下一步建议（按优先级，可和用户商量）

1. 让用户自己玩几把（置前窗口即可），按手感反馈调平衡：前期刷怪节奏、Boss 强度、Sniper 攻速。
2. 内容：主动技能/冲刺（右键或 Q 触发）、波间奖励/商店、遗物构筑、更多敌人类型（远程/飞行/自爆）、更多强化与进化。
3. 表现：隐藏原生击杀信息、血条/受击反馈、音效、粒子、受击数字。
4. 系统：存档/解锁（`scaffold_save_codes` 可用）、难度选择、无尽模式排行榜。
5. 工程：git 提交习惯、README/STATUS/AGENTS 保持更新、MCP 修补记录。
