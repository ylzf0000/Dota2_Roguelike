# Dota 2 肉鸽（类幸存者）开发进度记录

> 更新时间：第一次会话结束时 + 第二天续作验证（见下方"续作更新"）。

## 续作更新（第二天）

以下问题已在第二轮中解决/验证，下文保留原始记录仅作参考：

- ✅ **自动索敌已实现**：`GameMode.onTick` 里加入了自动攻击逻辑（每 0.3s 若 `!hero.IsAttacking() && !hero.IsMoving()` 则在 `hero.Script_GetAttackRange()+150` 内找最近敌人下达 `ATTACK_TARGET`）。英雄现在会自动攻击；实测 5 杀在 13.75s 升到 2 级。
- ✅ **升级 modifier 生效**：选卡后 `modifier_rogue_<id>` 正确挂到英雄且叠层（实测 `modifier_rogue_range` 让攻击距离 550→630；`modifier_rogue_health` 让 maxHP 580→700；`modifier_rogue_splash/attackspeed/crit` 均在 `FindAllModifiers` 中）。
- ✅ **三选一卡牌 UI**：截图确认 3 张卡（稀有度边框/名称/Lv.0→1/5/描述）；用 `dota_click` 实际点击中间卡与左卡均成功触发 `rogue_pick` 并应用（`upgradeLevels = {range:1, damage:1}`）。
- ✅ **"再来一局" 按钮**：置前后用 `dota_click`（nx=0.5, ny=0.562）点击成功，`gameOver=false`、wave=1、level=1、HP 580、升级清空。
- ✅ **镜头锁定**：窗口截图确认英雄固定在屏幕中央（`GameUI.SetCameraTarget(heroIndex)` 生效）。
- ✅ **完整循环已验证**：刷怪→自动攻击→升级→选卡→Boss（wave 5、wave 10 均正常刷出）→死亡结算→点击"再来一局"→重开。自动试玩（不操作移动）到 wave 11、level 10、98 杀后阵亡（Boss 可击杀）。
- 数值调整：Boss 缩放 stack 改为 `wave+2`（原来 +8，一测就秒人）；每次刷怪数量 `1+floor(wave/4)`；敌人血量成长 `(stack-1)*8-89`；基础 buff 攻击 +15（原 +10）；再生 4/秒/级（原 3）；灼烧 16/秒/级（原 12）。
- 注意：`-disable_stall_monitor` 已加入 MCP 的 launch args，`mcp__dota2__addon_launch_custom_game` 现在自动带上；MCP 的 `src/dota/*` 两处修补需在更新 MCP 后重新应用。
- 剩余可选：隐藏原生击杀信息、更多内容（主动技能/冲刺、商店、更多敌人/强化、音效、存档）。

## 一、环境与工具链（已完成）

### 1. MCP 服务器
- 仓库：`D:\Github\Dota2_Workshop_MCP`，已 `npm install` + `npm run build`（`dist/index.js` 可用）。
- 已接入 DeepSeek Harness：`C:\Users\84978\.dsh\profiles\desktop\cordis.patch.yml` 末尾加了

  ```yaml
  - insert:
      - id: mcp-dota2-workshop
        name: "@deepseek-ai/dsh-mcp-client"
        config:
          serverName: dota2
          transport: stdio
          command: node
          args: ["D:\\Github\\Dota2_Workshop_MCP\\dist\\index.js"]
          env:
            DOTA2_PATH: "D:\\SteamLibrary\\steamapps\\common\\dota 2 beta"
            DOTA2_ADDON_DIR: "D:\\Github\\Dota2_Roguelike"
          toolCallTimeoutMs: 300000
  ```

  工具以 `mcp__dota2__*` 暴露（本会话已验证可用，107 个工具）。
- 对 MCP 源码做了 2 处修补（重装/更新 MCP 后需重新应用，否则会复发）：
  1. `src/dota/process.ts`：Windows 下 spawn `.cmd/.bat`（`npm.cmd`）需要 `shell: true`，否则 Node 22 报 `EINVAL`（`addon_build` 用不了）。已修 + 已重新 build。
  2. `src/dota/launch.ts`：launch/restart 参数新增 `-disable_stall_monitor`（解决下面"Stall Detected"坑）。已修 + 已重新 build。
- 当前 MCP node 进程已用最新构建重启并自动重连。

### 2. 环境路径
- 真正的 Dota 2：`D:\SteamLibrary\steamapps\common\dota 2 beta`（`C:\Program Files (x86)\Steam\...\dota 2 beta` 是残缺目录，别用）。
- Node v22.14.0 / npm 11.15.0。
- GitHub 被 Steam++（Watt Toolkit）的 hosts 映射到 `127.0.0.1`，命令行访问 GitHub 需 `NODE_TLS_REJECT_UNAUTHORIZED=0` 走本地代理（只在需要下载时用）。

### 3. 工程与地图
- 工程目录（已迁移并初始化 git）：`D:\Github\Dota2_Roguelike`，GitHub：<https://github.com/ylzf0000/Dota2_Roguelike>
  - 基于 ModDota `TypeScriptAddonTemplate`（已 npm install；`package.json` name = `dota_roguelike`）。
  - `.gitignore` 会忽略编译产物（`game/scripts/vscripts/**/*.lua`、`content/panorama/scripts/custom_game/**/*.js`）与 Dota tools 缓存。
  - `scripts/utils.js` 已改为优先使用 `DOTA2_PATH`（本机 `find-steam-app` 会错选 C 盘残缺安装）。
  - `addon_link` 成功：工程内 `game/`、`content/` 是指向 Dota 安装目录的 junction：
    - `...\game\dota_addons\dota_roguelike`
    - `...\content\dota_addons\dota_roguelike`
- 地图：`rogue_arena`（用 `map_create` 克隆官方 `template_map`，已编译为 `game/maps/rogue_arena.vpk`，已在 `game/addoninfo.txt` 登记）。
  - 地图是 64×64 瓦片（世界 ±8192）的平坦模板图；开局把英雄传送到 `(0,0)` 中心。
- 自定义网络表声明：`game/scripts/custom_net_tables.txt`（KV3 格式，声明了 `rogue_hud`）。
- DebugSDK 已附加：`src/vscripts/mcp_debug.lua` + `addon_game_mode.ts` 里 `require`。
  - 注意：MCP `addon_attach_debug_sdk` 自动写入的是 `declare function require(module: string)`，tstl 会把它编成 `require(nil, "mcp_debug")` 并报错。已手工改成：

    ```ts
    declare function require(this: void, module: string): unknown;
    pcall(require, "mcp_debug");
    ```

    如果以后再次运行 `addon_attach_debug_sdk`，要检查这两行别被改坏。
- 已删除模板示例（`abilities/heroes/meepo/earthbind_ts_example.ts`、`modifiers/modifier_panic.ts` 及其编译产物），`npc_abilities_custom.txt` 已清空。

## 二、游戏代码（首版 MVP，已写完并能启动）

设计：**单人、类幸存者俯视角动作肉鸽；原生 Dota 英雄/单位/特效；数值强化 + 满级进化。**

### 主要文件
| 文件 | 作用 |
| --- | --- |
| `src/vscripts/GameMode.ts` | 主循环：开局、波次刷怪、Boss、经验/升级、三选一发牌、选卡、死亡、重开 |
| `src/vscripts/roguelike/upgrades.ts` | 12 个强化定义（id/名称/描述/稀有度/modifier 名） |
| `src/vscripts/modifiers/rogue_modifiers.ts` | 所有 `modifier_rogue_*`（属性、暴击、吸血、溅射、连锁闪电、灼烧、怪物缩放、开局基础 buff） |
| `src/common/events.d.ts` | 自定义事件与 net table 的类型声明（`rogue_offer`/`rogue_offer_clear`/`rogue_pick`/`rogue_restart`；`rogue_hud.state`） |
| `src/panorama/hud.ts` | HUD 客户端逻辑（TS 编译到 `content/panorama/scripts/custom_game/hud.js`） |
| `content/panorama/layout/custom_game/hud.xml` | HUD 布局：顶栏（波次/击杀/等级/XP 条/时间）、横幅、三选一 overlay、死亡结算 overlay |
| `content/panorama/styles/custom_game/hud.css` | 样式（暗色+金色、稀有度边框、卡牌 hover、进化高亮） |
| `src/vscripts/addon_game_mode.ts` | 模板入口（附加了 DebugSDK require） |

### 当前数值/规则
- 英雄：`npc_dota_hero_sniper`，开局传送到 `(0,0)`；`modifier_rogue_base` 给 +10 攻击、+2 护甲、+3 回血/秒。
- 禁用原生等级：`SetCustomXPRequiredToReachNextLevel` 全部 999999999 + `SetUseCustomHeroLevels(true)`；经验和等级完全自建。
- 升级：`xpNeed = 3 + level*2`；击杀给 xp（普通 1、gnoll 2、Boss 15+wave）。
- 波次：`WAVE_DURATION=15s`；`SPAWN_INTERVAL=2s`；每次刷 `1 + floor(wave/3)` 个（上限 6）；`MAX_ALIVE=45`；每 5 波出 Boss（按 `wave/5 % 3` 轮换 `npc_dota_neutral_centaur_khan` / `dark_troll_warlord` / `polar_furbolg_champion`，模型放大 1.6，stack = wave+8）。
- 敌人类型：近战 `npc_dota_creep_badguys_melee`；wave≥3 加远程 `npc_dota_creep_badguys_ranged`；wave≥6 加 `npc_dota_neutral_gnoll_assassin`。
- 敌人缩放（`modifier_rogue_creep`，stack=wave，Boss=wave+8）：
  - 血量：`(stack-1)*9 - 89`（百分比；wave1 近战 60 HP）
  - 伤害：`(stack-1)*7 - 65`（百分比）
- 敌人移动：`ExecuteOrderFromTable({OrderType: MOVE_TO_POSITION, Position: 英雄位置})`；每秒对距离 >650 的敌人重新下达；到位后自动攻击。
- 选卡时冻结：`offering=true` 时 onTick 直接 return（时间/刷新/波次都暂停），并给存活敌人加 `modifier_stunned` 600s；选择后移除。
- 12 个强化（上限 5 级，满级触发"进化"）：巨力、迅捷、疾风、体魄、再生、铁甲、鹰眼、致命、嗜血、分裂、连锁闪电、灼烧。详见 `upgrades.ts` 与 `rogue_modifiers.ts`。
- 死亡：轮询 `hero:IsAlive()` → `gameOver`，清怪、写 net table；HUD 显示"你倒下了"结算面板 + "再来一局"。
- 重开：`OnRestart` 重置计数、移除升级 modifier、`RespawnHero`、传送回中心、补回 `modifier_rogue_base`、清怪。
- 镜头：hud.ts 里 `GameUI.SetCameraTarget(英雄 entity index)` 锁定（未最终验证）。

### 已验证通过（在运行中的游戏里）
- `dota_doctor` 全部 OK（Dota 路径、Workshop Tools、工程识别、已链接）。
- `addon_build` OK（panorama tsc + vscripts tstl）。
- 启动到 `GAME_IN_PROGRESS`；HUD 渲染正常（窗口截图确认顶栏/横幅"第 5 波 · BOSS 来袭！"/死亡面板"你倒下了…"）。
- 击杀 → 经验 → 升级 → 服务器发 `rogue_offer` → 客户端选卡 → `rogue_pick` → `upgradeLevels` 记录了 `chain:1`（一次成功）。
- 重开（直接调用 `GameRules.Addon:OnRestart()`）成功：wave=1、英雄存活、位置 (0,0)、满血。
- 敌人血量缩放生效（wave1 近战 `GetMaxHealth()=60`）。
- DebugSDK 的 `mcp_eval` / `mcp_state` / `mcp_dump` 可用（注意 `mcp_eval` 命令太长会被引擎忽略："Command too long... ignoring!"，调试片段要短）。

## 三、已知问题 / 明天优先事项

1. **【必须】英雄不会自动索敌攻击**
   - 现象：开局传送后英雄 idle 且 `IsAttacking()==false`、`GetAttackTarget()==nil`，敌人贴身也不打；手动 `ExecuteOrderFromTable` 给英雄发一次攻击指令后，立刻正常攻击并连杀。
   - 计划：在 `GameMode.onTick` 加自动攻击（每 0.3~0.5s：若 `!hero.IsAttacking() && !hero.IsMoving()`，在 `hero.Script_GetAttackRange()+150` 内找最近存活敌人，发 `ExecuteOrderFromTable({UnitIndex: hero.entindex(), OrderType: UnitOrder.ATTACK_TARGET, TargetIndex: enemy.entindex()})`）。注意不要打断玩家右键移动。
2. **【验证】升级 modifier 是否真正加到英雄身上**
   - 一次 `chain:1` 后 `FindAllModifiers()` 里没有 `modifier_rogue_chain`（只有 `modifier_sniper_keen_scope`）。但后来手动 eval `AddNewModifier("modifier_rogue_base"/"modifier_rogue_damage")` 能成功且 `HasModifier==true`（说明注册正常）。
   - 需重启游戏后重新验证 `applyUpgrade` 路径；如果 `chain` 生效了（OnAttackLanded 触发闪电），再看表现。
3. **【验证】"再来一局" 按钮点击**
   - 之前 Dota 窗口没在前台时，MCP 的点击打到了 Harness GUI 上（所以两次点击没反应）。后来控制台日志出现过客户端空事件 `{}` + `[roguelike] run restarted`，说明事件通路是通的。
   - 明天先把 Dota 窗口置前再点（见"踩坑"里的 PowerShell 技巧），确认按钮 → `rogue_restart` → 重开全链路。
4. **【验证】镜头锁定**：`hud.ts` 的 `GameUI.SetCameraTarget(heroIndex)` 已加，但当时截图是 GUI，未确认；用窗口截图确认英雄居中。
5. **【验证】三选一卡牌 UI**：3 张卡布局、稀有度颜色、Lv.x→x+1 / max、进化标记、鼠标悬停、点击选卡。目前只验证过"选卡事件能到服务器"。
6. **【平衡】刚改过第一版数值**（怪 -89% 血起步每波 +9%、-65% 伤害起步每波 +7%、刷怪间隔 2s、每次 1+wave/3、基础上 +10 攻 +2 甲 +3 回血）。需要实测 1~10 波节奏：是否太难/太简单、Sniper 攻速是否太慢、Boss 强度。
7. **【可选】后续内容**（MVP 之外）：波间奖励/商店、更多敌人类型与技能、主动技能/闪避冲刺、更多强化与进化、音效、存档/解锁、联机。

## 四、踩坑记录

- **"Stall Detected" 隐藏模态框卡死客户端**：首次加载地图时（shader/terrain 缓存编译慢）引擎 watch dog 弹出一个隐藏的 `WatchdogThreadWndClass` 窗口（标题 "Stall Detected"），阻塞客户端渲染线程（服务器线程仍在跑 → 看起来游戏在动，但窗口隐藏/截图黑/`jpeg` 无输出）。`dota_dismiss_dialog` 对它无效（无子按钮窗口，MCP 枚举不到）。
  - 解决：启动参数加 **`-disable_stall_monitor`**（已加进 MCP `launch.ts`）。加了之后窗口正常显示、截图正常。
- **Dota 窗口会被隐藏 / 被 Harness GUI 盖住**：
  - 现象：`IsWindowVisible==false`（style 缺 `WS_VISIBLE`），但 `GetForegroundWindow` 仍报 "Dota 2"；MCP `dota_screenshot(window)`、`dota_click` 会拿到/点到全屏在前的 Harness GUI。
  - 解决（临时）：PowerShell 里 `SetWindowLong(hwnd, GWL_STYLE, style | 0x10000000)` + `SetWindowPos(HWND_TOPMOST, SWP_SHOWWINDOW)` + `AttachThreadInput` + `SetForegroundWindow` 把 Dota 置前（脚本在会话记录里）。之后 MCP 截图/点击才正常。MCP 自带的 `dota_focus_window` 在 Harness 全屏在前时并不可靠。
- **`ExecuteOrderFromTable` 的 `ATTACK_TARGET` 在目标超出视野时被拒绝**：报 `Target can't be seen by the unit's team.`（引擎还打印 `tried to execute invalid order (26)`，容易误导）。改用 `MOVE_TO_POSITION` 到英雄当前位置，到位后自动攻击。
- **tstl 的全局 `require` 处理**：`declare function require(module: string)` 会被编成 `require(nil, "...")`；要写 `declare function require(this: void, module: string): unknown`，再用 `pcall(require, "...")`。
- **Dota 自定义网络表必须先声明**：`game/scripts/custom_net_tables.txt`（KV3 文本格式），否则 `SetTableValue` 报 `Unknown custom nettable 'xxx'`。
- **修饰器文件必须被 import**（side-effect import）才能执行 `registerModifier`/`LinkLuaModifier`；`GameMode.ts` 里已有 `import "./modifiers/rogue_modifiers";`（编译后是 `require("modifiers.rogue_modifiers")`）。
- **`find-steam-app` 选错 Dota 安装**（C 盘残缺目录）：`scripts/utils.js` 已优先 `DOTA2_PATH`。
- **Node 22 下 spawn `npm.cmd` 需 `shell:true`**：已修 MCP `process.ts`。
- **`mcp_eval` 命令长度限制**：片段太长会被引擎丢弃（`Command too long... ignoring!`）。
- **`dota_doctor` / VConsole 端口**：VConsole 默认 29000；MCP 上次启动的游戏已关闭。
- **`print()` 输出**：服务器 `print` 会出现在 VConsole 日志里（以 `[roguelike]` 前缀），用 `dota_read_console_log` 查。

## 五、常用命令

- 启动到地图（MCP）：
  ```
  mcp__dota2__addon_launch_custom_game { map: "rogue_arena" }
  ```
  （现在会自动带 `-disable_stall_monitor`）
- 或手动启动：
  ```
  "D:\SteamLibrary\steamapps\common\dota 2 beta\game\bin\win64\dota2.exe" -novid -disable_stall_monitor -tools -addon dota_roguelike -console -insecure -dev -uidev -vconport 29000 +sv_cheats 1 +developer 1 +dota_launch_custom_game dota_roguelike rogue_arena
  ```
- 重新编译：`mcp__dota2__addon_build`
- 热重载 Lua（不重启）：`mcp__dota2__dota_reload_scripts { build:false }`
- 调试：
  - `mcp__dota2__dota_debug_dump { section: "state" }`
  - `mcp__dota2__dota_lua_eval { code: "GameRules:State_Get()" }`（注意用 Lua 冒号语法，片段要短）
  - `mcp__dota2__dota_read_console_log { grep: "roguelike" }`
  - `mcp__dota2__dota_screenshot { method: "window" }`
- 打包配置：`C:\Users\84978\.dsh\profiles\desktop\cordis.patch.yml`（`- insert: mcp-dota2-workshop`）
