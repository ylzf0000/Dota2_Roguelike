# Dota 2 Roguelike（类幸存者动作肉鸽）

一个基于 **Dota 2 Workshop Tools**（TypeScript → Lua / Panorama UI）的自定义游戏：自动攻击、波次刷怪、升级三选一、满级进化、装备商店、每 5 波 Boss、死亡重开。

<p>
  <img src="docs/screenshots/upgrade-pick.jpg" width="49%" alt="升级三选一" />
  <img src="docs/screenshots/gameplay.jpg" width="49%" alt="战斗画面" />
  <img src="docs/screenshots/shop.jpg" width="49%" alt="装备商店" />
  <img src="docs/screenshots/game-over.jpg" width="49%" alt="死亡结算" />
</p>

## 玩法

- 单人游玩（当前为本地工具模式 / 自己开房测试），英雄会自动攻击攻击范围内最近的敌人。
- 右键移动走位（配合射程/移速强化风筝怪群）。
- 击杀敌人获得经验和**金币**；升级时弹出 **三选一强化卡**（普通 / 稀有 / 史诗），点击卡牌选择。
- 共 12 个强化，每个最高 5 级，**满级触发"进化"**，获得额外效果。
- 按 **B**（或点顶栏「商店 [B]」）打开**装备商店**：战斗暂停，用金币购买 Dota 原生装备（最多 6 件，重开清空）。
- 每 15 秒进入下一波，每 5 波出现一个 Boss（半人马可汗 / 黑暗巨魔军阀 / 极地熊怪冠军轮换）。
- 死亡后显示结算面板（存活时间 / 波次 / 击杀 / 等级），点击 **再来一局** 重新开始。
- 屏幕保留 Dota 原生**人物面板**（狙击手头像 / 血蓝 / 技能栏）、**小地图**和**6 格物品栏**。
- 狙击手的外观换成了 Dota 饰品套装 **Odogaron Armor**（Monster Hunter 联动，见下文「外观」）。

## 强化一览

| 强化 | 稀有度 | 每级效果 | 满级进化 |
| --- | --- | --- | --- |
| 巨力 | 普通 | 攻击力 +12 | 再 +30 攻击力 |
| 迅捷 | 普通 | 攻击速度 +20 | 再 +40 攻击速度 |
| 疾风 | 普通 | 移动速度 +20 | 再 +40 移动速度 |
| 体魄 | 普通 | 最大生命 +120 | 再 +8 生命回复/秒 |
| 再生 | 稀有 | 生命回复 +4/秒 | 再 +5 生命回复/秒 |
| 铁甲 | 稀有 | 护甲 +3 | 再 +10 护甲 + 15% 魔抗 |
| 鹰眼 | 稀有 | 攻击距离 +80 | 再 +150 攻击距离 |
| 致命 | 稀有 | 暴击率 +8%（200% 伤害） | 暴击伤害 300% |
| 嗜血 | 史诗 | 攻击吸血 +5% | 再 +5% 吸血，每次攻击额外回复 1% 最大生命 |
| 分裂 | 史诗 | 攻击溅射 25%（范围 250） | 范围 400，溅射 +15% |
| 连锁闪电 | 史诗 | 每 4 次攻击电击 2 个敌人（60+35/级） | 电击 4 个目标，伤害 +50% |
| 灼烧 | 史诗 | 攻击点燃 3 秒（16/秒/级） | 持续 5 秒，伤害 +50% |

## 商店与装备

- **金币来源**（击杀时获得，仅英雄击杀）：近战小兵 +4、远程小兵 +5、gnoll 刺客 +7、Boss +30+波次×2。
- 按 **B** 或点顶栏「商店 [B]」开关商店；**商店/选卡打开时战斗暂停**（刷怪、计时、敌人动作都停）。
- 每件装备只能买一次，最多装备 **6 件**（主物品栏 6 格）；金币不足/重复/格满会被服务器拒绝。
- 装备是 Dota 原生道具（`item_*`），属性与特效由引擎生效：力量/敏捷/智力、攻击力、攻速、移速、生命回复、吸血、暴击、攻击距离、闪电链等。
- **再来一局会清空金币和所有装备**。

| 装备 | 价格 | 效果 |
| --- | --- | --- |
| 铁树枝干 | 15 | 全属性 +1 |
| 力量手套 | 25 | 力量 +3 |
| 敏捷便鞋 | 25 | 敏捷 +3 |
| 头环 | 30 | 全属性 +2 |
| 速度之靴 | 30 | 移动速度 +45 |
| 加速手套 | 35 | 攻击速度 +20 |
| 攻击之爪 | 35 | 攻击力 +9 |
| 治疗指环 | 60 | 生命回复 +4.5/秒 |
| 欢欣之刃 | 70 | 敏捷 +10 |
| 食人魔之斧 | 70 | 力量 +10 |
| 阔剑 | 75 | 攻击力 +15 |
| 吸血面具 | 80 | 攻击吸血 18% |
| 魔龙枪 | 130 | 敏捷 +15、力量 +10、攻击距离 +130 |
| 水晶剑 | 150 | 攻击力 +32，30% 几率 160% 暴击 |
| 漩涡 | 160 | 攻击力 +25、攻速 +25，25% 几率闪电链 |
| 振奋宝石 | 160 | 攻击速度 +60 |
| 恶魔刀锋 | 190 | 攻击力 +40 |
| 金箍棒 | 240 | 攻击力 +55、攻速 +50，攻击不会落空 |
| 蝴蝶 | 260 | 敏捷 +30、攻速 +30、攻击力 +30、闪避 30% |
| 代达罗斯之殇 | 280 | 攻击力 +88，30% 几率 225% 暴击 |

## 人物 UI、小地图与外观

- **人物 UI / 小地图 / 物品栏**：`src/panorama/hud.ts` 通过 `GameUI.SetDefaultUIEnabled` 只隐藏原生顶栏、原生商店、击杀信息等，保留 `ACTION_PANEL`（英雄头像/血蓝/技能）、`ACTION_MINIMAP`（小地图）、`INVENTORY_PANEL`/`INVENTORY_ITEMS`（6 格物品栏）。
- **小地图**：地图刚克隆模板时没有 overview，已用控制台 `dota_minimap_create` 生成 `content/materials/overviews/rogue_arena.{tga,txt,vmat}` 与 `game/resource/overviews/rogue_arena.txt`（`pos_x -8192, pos_y 8192, scale 16`）。如果小地图再次变空白，重新执行 `dota_minimap_create` 并重载地图即可。
- **狙击手外观**：`game/scripts/npc/npc_heroes_custom.txt` 覆盖 `npc_dota_hero_sniper`，用 `Creature → AttachWearables → ItemDef` 挂上 **Odogaron Armor** 五件套（ItemDef `34256/34257/34258/34259/34260`：Garon Rifle / 臂 / 肩 / 头 / 背）。换套装 = 改这 5 个 ItemDef（`scripts/items/items_game.txt` 里任意狙击手套装）并**重启游戏**（KV 不能热更）。当前套装来自 2025 年 Monster Hunter 联动，模型全部在 Dota 本体 VPK 里，不引入自定义模型。

## 环境要求

- Windows + **Dota 2** + **Dota 2 Workshop Tools**（免费 DLC）
- Node.js ≥ 18（开发时使用 22）
- 可选：[Dota2_Workshop_MCP](https://github.com/ex3lite/Dota2_Workshop_MCP)（让 AI 通过 MCP 直接驱动 Dota 2 开发/调试）

## 快速开始

```bash
git clone https://github.com/ylzf0000/Dota2_Roguelike.git
cd Dota2_Roguelike
npm install          # 同时运行 scripts/install.js：把 game/ content/ 链接进 Dota 安装目录（junction）
npm run build        # 编译 TypeScript → Lua / Panorama JS
```

- 如果自动检测不到 Dota，设置环境变量 `DOTA2_PATH` 指向 `...\steamapps\common\dota 2 beta`（`scripts/utils.js` 会优先使用它）。
- 启动地图：

```bash
"D:\SteamLibrary\steamapps\common\dota 2 beta\game\bin\win64\dota2.exe" \
  -novid -disable_stall_monitor -tools -addon dota_roguelike -console -insecure -dev -uidev \
  -vconport 29000 +sv_cheats 1 +developer 1 +dota_launch_custom_game dota_roguelike rogue_arena
```

- 或在 Dota 2 的 Workshop Tools 中打开 addon `dota_roguelike`、地图 `rogue_arena`。
- 若通过 MCP 使用：`addon_launch_custom_game { map: "rogue_arena" }` 即可。
- `-disable_stall_monitor` 用于避免首次加载地图（shader 编译慢）时引擎弹出隐藏的 "Stall Detected" 模态框卡住客户端。

## 项目结构

```
├── src/
│   ├── common/events.d.ts            # 自定义事件与 net table 的类型声明（含商店事件/金币/shopOpen）
│   ├── panorama/hud.ts               # HUD 客户端逻辑（编译为 content/panorama/scripts/custom_game/hud.js）
│   └── vscripts/
│       ├── GameMode.ts               # 游戏主循环：开局/波次/Boss/经验/金币/选卡/商店/死亡/重开
│       ├── roguelike/upgrades.ts     # 12 个强化定义
│       ├── roguelike/shop.ts         # 20 件商店装备目录与价格
│       ├── modifiers/rogue_modifiers.ts  # 全部 modifier 实现
│       ├── lib/                      # tstl-utils、dota_ts_adapter、timers
│       └── mcp_debug.lua             # MCP DebugSDK（开发调试用，可选）
├── content/panorama/
│   ├── layout/custom_game/hud.xml    # HUD 布局（顶栏/金币/商店按钮/选卡/商店/结算）
│   ├── styles/custom_game/hud.css    # HUD 样式
│   └── scripts/custom_game/          # 编译产物（.gitignore 忽略）
├── content/maps/rogue_arena.vmap     # 地图源文件（编译 .vpk 不入库）
├── content/materials/overviews/      # 小地图源素材（dota_minimap_create 生成）
├── game/
│   ├── addoninfo.txt                 # 地图登记（rogue_arena）+ B 键默认绑定 Default_Keys
│   ├── resource/overviews/rogue_arena.txt  # 小地图坐标/缩放
│   ├── scripts/custom_net_tables.txt # 声明 rogue_hud net table
│   └── scripts/npc/
│       ├── npc_abilities_custom.txt
│       └── npc_heroes_custom.txt     # 狙击手饰品覆盖（AttachWearables）
├── scripts/                          # install / launch / copy-debug 脚本
├── docs/screenshots/                 # 截图（gameplay / upgrade-pick / shop / game-over）
├── STATUS.md                         # 开发进度与踩坑记录
└── package.json
```

## 开发

```bash
npm run dev          # 监听编译（panorama + vscripts）
npm run build        # 一键编译（含把 DebugSDK 拷进 game/）
```

- **给 AI 助手 / 接手者的完整上下文**（设计决策、环境事实、代码地图、当前数值、工作流程、踩坑记录、路线图）见 [AGENTS.md](AGENTS.md)。
- 进度与历史见 [STATUS.md](STATUS.md)。

- 本地 `game/`、`content/` 是指向 Dota 安装目录的 junction（首次 `npm install` 时由 `scripts/install.js` 建立）。
- 如使用 Dota2_Workshop_MCP：`dota_doctor` / `addon_build` / `addon_launch_custom_game` / `dota_lua_eval` / `dota_screenshot` / `dota_read_console_log` 等工具可以直接驱动本工程。
- 调试 SDK：`src/vscripts/addon_game_mode.ts` 顶部有 `pcall(require, "mcp_debug")`。注意需要 `declare function require(this: void, module: string): unknown;`，否则 tstl 会把它编译成 `require(nil, "mcp_debug")` 报错。

### 常见坑（详见 STATUS.md）

- `scripts/utils.js` 优先使用 `DOTA2_PATH`：本机的 `find-steam-app` 可能选到 C 盘的残缺安装。
- 自定义 net table 必须先写进 `game/scripts/custom_net_tables.txt`（KV3 文本格式）。
- 敌人朝英雄移动用 `MOVE_TO_POSITION` 指令，不要用 `ATTACK_TARGET`（目标在视野外会被引擎拒绝）。
- 引擎不会自动让被传送后的英雄索敌，所以 `GameMode.onTick` 里自带自动攻击逻辑。
- 修改了 JSON/TS 后先 `npm run build`，KV / 结构变化需要重启游戏（`script_reload` 只能热更函数体）。

## 状态与路线图

- **MVP 已完成**并通过 MCP 自动化验证（刷怪 → 自动攻击 → 升级 → 选卡 → Boss → 死亡结算 → 重开），详见 [STATUS.md](STATUS.md)。
- **已追加**：原生人物 HUD / 小地图 / 物品栏、装备商店（金币掉落、20 件装备、B 键开关、暂停战斗、6 格上限）、狙击手饰品套装（Odogaron Armor）。
- 后续可做：主动技能 / 冲刺、遗物构筑、更多敌人类型与强化、音效、存档与解锁、商店扩展（出售/合成）、饰品套装切换、联机合作。

## 致谢与许可

- 基于 [ModDota TypeScriptAddonTemplate](https://github.com/ModDota/TypeScriptAddonTemplate)（MIT）
- 类型声明：[@moddota/dota-lua-types](https://github.com/ModDota/TypeScriptDeclarations)、[@moddota/panorama-types](https://github.com/ModDota/TypeScriptDeclarations)
- 由 [Dota2_Workshop_MCP](https://github.com/ex3lite/Dota2_Workshop_MCP) 工具链辅助开发（本项目使用其分叉：[ylzf0000/Dota2_Workshop_MCP](https://github.com/ylzf0000/Dota2_Workshop_MCP)）
- 本仓库采用 MIT License（见 [LICENSE](LICENSE)）
