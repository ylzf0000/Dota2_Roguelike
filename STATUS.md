# STATUS — 开发状态记录

> 最后更新：2026-12-18
> 接手请看 [AGENTS.md](AGENTS.md)（AI 工作区指令，含环境/流程/踩坑）；用户向说明看 [README.md](README.md)。

## 当前状态

- **MVP 完成，MCP 自动化验证通过**（刷怪 → 自动攻击 → 升级三选一 → 选卡 → Boss → 死亡结算 → 重开）。
- 仓库在 `D:\Github\Dota2_Roguelike`，已推送到 GitHub：<https://github.com/ylzf0000/Dota2_Roguelike>（`main` 分支）。
- Dota 2 Workshop MCP 的 `DOTA2_ADDON_DIR` 指向 `D:\Github\Dota2_Roguelike`；`dota_doctor` 正常。
- 游戏当前版本可在 `dota_launch_custom_game` / `addon_launch_custom_game {map:"rogue_arena"}` 下运行（启动参数带 `-disable_stall_monitor`）。

## 已完成功能

- [x] 单人模式，强制英雄 `npc_dota_hero_sniper`，传送到地图中心 `(0,0)`，开局基础 buff（`modifier_rogue_base`：+15 攻击 / +2 护甲 / +3 回血/秒）。
- [x] 自建经验/等级系统（禁用原生等级）：`xpNeed = 3 + level*2`，击杀 XP：普通 1、gnoll 2、Boss 15+wave。
- [x] 自动攻击：`onTick` 每 0.3s 当 `!IsAttacking && !IsMoving` 时对 `Script_GetAttackRange()+150` 内最近敌人下 `ATTACK_TARGET`。
- [x] 波次刷新：每 15s 下一波，每 2s 刷 `1+floor(wave/4)` 个（≤6），存活上限 45，每波前 3s 缓冲；每 5 波 Boss（3 种轮换，模型 1.6 倍，stack=wave+2）。
- [x] 敌人 AI：生成时 `MOVE_TO_POSITION` 朝英雄，每秒对 >650 距离的敌人重新下达；到位自动攻击。
- [x] 12 个升级（上限 5 级，满级进化），三选一 UI（普通/稀有/史诗边框、Lv 显示、进化标记、点击选卡）。
- [x] 选卡冻结（`offering` 期间暂停、敌人 `modifier_stunned` 600s）。
- [x] HUD：顶栏（波次/击杀/等级/XP 条/时间）、波次/BOSS 横幅、三选一 overlay、死亡结算 overlay（存活时间/波次/击杀/等级 + 再来一局按钮）、隐藏原生 HUD、`GameUI.SetCameraTarget` 镜头锁英雄。
- [x] 死亡 → 清怪 → 结算；"再来一局"（`rogue_restart`）→ `OnRestart` 重置（清升级、RespawnHero、传送回中心、补基础 buff、清怪）。
- [x] 工具链：MCP 接入 DSH、DebugSDK（`mcp_debug.lua`，`pcall(require,"mcp_debug")`）、`npm run build` 含 `build:debug` 拷贝、Dota tools 缓存 gitignore。
- [x] 文档：README（玩法/强化表/快速开始/结构）、AGENTS.md（工作区指令/流程/踩坑）、本文件、docs/screenshots 3 张截图。

## 验证记录（第二轮，均在运行中的游戏里完成）

- 自动试玩（不操作移动、按优先级选卡：splash/chain/attackspeed/damage/crit/lifesteal/health/…）打到 **wave 11、level 10、98 杀**后阵亡；wave 5 / wave 10 Boss 正常刷出并可击杀。
- 随机/弱选卡（regen、burn）+ 不移动会在 wave 4 左右阵亡（数值上属于选卡与走位差异，非 bug）。
- `dota_click` 点三选一卡牌（中间/左边）均成功：`upgradeLevels` 增加、`modifier_rogue_range` 让攻击距离 550→630、`modifier_rogue_health` 让 maxHP 580→700。
- 点"再来一局"（`nx=0.5, ny=0.562`）成功：`gameOver=false`、wave=1、level=1、HP 580、升级清空。
- 镜头锁定：截图确认英雄位于屏幕中央。
- `dota_doctor` / `addon_build` / `dota_lua_eval` / `dota_debug_dump` / `dota_read_console_log` / `dota_screenshot` 均可用。

## 当前数值（详见 AGENTS.md §5）

- 波次：`WAVE_DURATION=15`、`SPAWN_INTERVAL=2`、`SPAWN_GRACE=3`、`MAX_ALIVE=45`、`BOSS_EVERY=5`。
- 怪物缩放（`modifier_rogue_creep`，stack=wave，Boss=wave+2）：血量% `(stack-1)*8 - 89`；伤害% `(stack-1)*7 - 65`。
- 各升级数值：巨力 +12/级（进化 +30）；迅捷 +20 攻速/级（+40）；疾风 +20 移速/级（+40）；体魄 +120 血/级（进化 +8 回血/秒）；再生 +4 回血/级（+5）；铁甲 +3 甲/级（+10 甲/+15% 魔抗）；鹰眼 +80 射程/级（+150）；致命 +8% 暴击（200%→满级 300%）；嗜血 5%/级（满级 +5% + 1% maxHP/次）；分裂 25%/级 250 范围（满级 400 范围 +15%）；连锁闪电 4 次攻击/2 目标 60+35/级（满级 4 目标 +50%）；灼烧 3 秒 16/秒/级（满级 5 秒 +50%）。

## 待办 / 路线图

1. 让用户实际试玩并反馈手感 → 细调前期节奏、Boss 强度、Sniper 攻速（可考虑增加前期射速或暴击率）。
2. 内容扩展：主动技能 / 冲刺、波间奖励或商店、遗物构筑、更多敌人类型（远程/飞行/自爆/精英）、更多强化与进化、难度选择。
3. 表现：隐藏原生击杀信息、受击/伤害数字、音效与粒子、血条。
4. 系统：存档/解锁（MCP 有 `scaffold_save_codes`）、无尽模式、排行榜、联机。
5. 工程：保持 AGENTS.md / STATUS.md / README.md 更新；每次大改后 `git commit && git push`。

## 历史

### Session 1（2026-12-17）
- 搭建 MCP（Dota2_Workshop_MCP）+ 接入 DSH（`cordis.patch.yml` 的 `mcp-dota2-workshop`）。
- 修复 MCP `process.ts`（npm.cmd 需 shell）与 `launch.ts`（`-disable_stall_monitor`）。
- 从 ModDota `TypeScriptAddonTemplate` 建工程、链接 Dota、创建并编译 `rogue_arena` 地图。
- 首版 GameMode / upgrades / modifiers / HUD（XML+CSS+TS）、DebugSDK、`custom_net_tables.txt`。
- 解决 DebugSDK `require(nil,…)`（`this: void` + pcall）、`ATTACK_TARGET` 视野限制（改 MOVE_TO_POSITION）、Stall Detected 弹窗。

### Session 2（2026-12-18）
- 加入英雄自动攻击；验证升级 modifier、卡牌 UI 点击、再来一局按钮、镜头锁定；完整循环验证。
- 数值调整：Boss 缩放 stack +8 → +2；刷怪 `1+floor(wave/4)`；血量成长 9→8；基础攻击 10→15；再生 3→4；灼烧 12→16。
- 迁移到 `D:\Github\Dota2_Roguelike`，重建 junction，更新 DSH MCP 配置的 `DOTA2_ADDON_DIR`。
- `git init -b main`、初始提交 `60c9d84`、创建 GitHub 仓库并 push；新增 README（含截图）、`scripts/copy-debug.js` + `build:debug`、`.gitignore` 缓存项；旧 workspace 副本删除。

### Session 3（2026-12-18）
- 把"记忆"落进仓库：新增本文件的当前版与 `AGENTS.md`（工作区自动指令，含环境事实、设计方向、代码地图、数值、工作流程、窗口焦点技巧、踩坑、路线图）。
