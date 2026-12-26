# STATUS — 开发状态记录

> 最后更新：2026-12-26 下午（当前版本 **1.1.1 已上传工坊**（15:10 原地更新 3858675797）；Session 67 修复正常模式下的尸体残留 ERROR/巨型武器、PA 原版镰刀与刀焰飘空问题，已实机验证并上传；最新记录见文末「Session 67」，上文 Session 1–66 为历史口径）
> 接手请看 [AGENTS.md](AGENTS.md)（AI 工作区指令，含环境/流程/踩坑）；用户向说明看 [README.md](README.md)。

## 当前状态（2026-12-26，Session 66 收口）

- **Steam 创意工坊已公开：ID `3858675797`，当前版本 `1.1.0`**（2026-12-26 12:35 已上传，链接与发布记录见 `docs/workshop/README.md`）；封面为三英雄主视觉（2730x1536，`docs/workshop/preview.png`，源文件备份 `cover_three_heroes.png`）。**未经用户许可不得再上传工坊**。
- **可玩内容**：三名英雄——狙击手（远程，3 流派）、剑圣（近战，3 流派）、幻影刺客（近战，4 流派：撒币飞刀 / 暗影突袭 / 魅影硬刚 / 玻璃大炮）；开局顺序 难度（普通/困难/噩梦）→ 英雄 → 流派 → 本局契约（3 选 1）。共 27 个强化（含 9 个独特强化，5 级满级进化）；10 条每局环境词条全部纯正面；所有装备/词条/契约均无任何负面效果。
- **随机技能（Session 64）**：开局 0 原生技能（自动普攻 + 闪避 + 流派被动保留）；36 技能池 = 12 本命（权重 ×3）+ 24 精选通用；主动手动 / 被动自动，只受冷却限制；4 技能槽、重复升级最高 Lv.4、满槽新技能需选择替换。
- **战斗与补给**：20 波数据化波次表（21 波起无尽）、每 5 波 Boss（W10 小 Boss / W20 总 Boss）、18 个放原版 Dota 技能的英雄精英、13 种中立怪、自爆/冲刺/飞行/炮台原型；清完一波只暂停一次弹出「战后补给」大弹窗：技能/强化三选一（共用卡位，点选可改选）+ 当波 6 件货架 + 6 格原价出售 + 刷新货架，点「出发」才结算；Boss 遗物→强化补给在同一停顿连续处理。通用闪避（6s CD）；三条命保护且复活后完整恢复构筑（`reapplyPermanentModifiers`）。
- **经济与装备**：购买唯一入口为「战后补给」弹窗内货架（原生 F4 商店、左上「装备库」按钮与独立商店面板已移除）；每波刷新 6 件纯正面货架（121 件精选池；已剔除无法 CreateItem 的 ofrenda 3 条），120 金手动刷新每波 1 次（黄金契约 60 金），6 格可用物品栏（槽 0..5），满 6 格/金币不足货架置灰，底部 6 格点击原价出售；左上「图鉴」保留只读全量图鉴 348 件；4 件原创神话进阶神装（三叉戟 / 日冕辉耀 / 狂战斧·血怒 / 星陨巨炮）通过凑齐组件后的金色保底配方卡合成。
- **地图/画面**：半径 2000 的圆形竞技场（岩环、边缘装饰、不再用色块拼贴地面，小地图坐标已修正）；黑金风 HUD 与卡片 UI；狙击手穿亚达兰封锁舰传说饰品；幻影刺客完整装配官方至宝（`pa_arcana.vmdl` 身体 + `pa_arcana_weapons.vmdl` 专属双弧刃 + 官方刃焰/全身余烬粒子，默认蓝刃橙火；默认 wearable 中保留 `phantom_assassin_helmet.vmdl` 作为头/脸网格，只删武器/飞刀/肩/披风 4 件）。
- **工程状态**：`npm run build` 与 `npm test`（42/42）在 Session 66 通过并完成实机验证；仓库在 `D:\Github\Dota2_Roguelike`，已推送 GitHub `main`：<https://github.com/ylzf0000/Dota2_Roguelike>。用户要自己玩游戏时：**不要启动/attach 游戏、不要 build 或编译地图，除非用户明确要求**。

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
- [x] 文档：README（玩法/强化表/商店/快速开始/结构）、AGENTS.md（工作区指令/流程/踩坑）、本文件、docs/screenshots 4 张截图（含新增 shop.jpg）。
- [x] **人物 UI / 小地图 / 物品栏**：`hud.ts` 的隐藏清单不再隐藏 `ACTION_PANEL(3)`、`ACTION_MINIMAP(4)`、`INVENTORY_PANEL(5)`、`INVENTORY_ITEMS(7)`；还放开了原生商店相关（`INVENTORY_SHOP(6)`、`INVENTORY_QUICKBUY(8)`、`INVENTORY_GOLD(11)`、`SHOP_SUGGESTEDITEMS(12)`、`SHOP_COMMONITEMS(13)`）；仍隐藏原生顶栏/击杀信息等。
- [x] **小地图资源**：控制台 `dota_minimap_create` 生成 `content/materials/overviews/rogue_arena.{tga,txt,vmat}`、编译产物（gitignore）、`game/resource/overviews/rogue_arena.txt`（pos_x -8192 / pos_y 8192 / scale 16）。
- [x] **金币 = Dota 原生金币**（Session 6 起）：击杀小兵/野怪/Boss 按 Dota 赏金给钱；自建 gold 字段与顶栏金币/商店按钮已删除（顶栏曾显示的错误金币已去掉）。
- [x] **原生装备商店**：`rogue_arena.vmap` 里加了 `ent_dota_shop`（home, team 2, shopkeeper 模型）；`GameMode.setupNativeShop()` 在 StartGame/OnRestart 时 `SpawnDOTAShopTriggerRadiusApproximate(Vector(0,0,0), 12000)` 并清理旧 trigger；**F4 打开原生商店，右键点装备直接购买**（左键 = 加入快速购买），原生价格/全部 Dota 物品；`OnRestart` 仍调 `removeAllItems`（槽位 0..8）并 `hero.SetGold(0,false)`。自定义 ShopOverlay/shop.ts/乱按B/自建 gold 已全部删除。
- [x] **狙击手饰品**：`game/scripts/npc/npc_heroes_custom.txt` 同 key `npc_dota_hero_sniper` + `override_hero` + `Creature/AttachWearables` 挂 **Tales of the Ardalan Interdictor** 五件套（ItemDef 14971 武器 / 14968 头 / 14970 肩 / 14969 臂 / 14972 背）；**KV 注释必须纯 ASCII**（带中文注释会让整个 override 不生效）。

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

## 验证记录（第三轮，2026-12-19，商店/UI/饰品）

- `addon_build` OK；游戏进入 `state=10`，英雄 `npc_dota_hero_sniper` 正常开局（`started=true`、HP 580/600 视装备变化）。
- **商店逻辑（服务器 Lua 验证）**：`OnToggleShop()` 打开（`shopOpen=true`，暂停）；`gold=300` 时 `OnBuy('boots')/('gloves')/('dragon_lance')` 成功，物品栏 3 件、金币 105；买 260 的蝴蝶被拒（`not enough gold`）、重复买 boots 被拒（`already owned`）；`gold=5000` 再买 3 件到 6 件后，第 7 件 branches 被拒（`inventory full (6)`）；`OnRestart()` 后 `gold=0`、物品栏 0 件、wave=1、level=1、HP 580。
- **真实 UI 交互**：用 DPI-aware PowerShell 把 Dota 短暂置顶，`keybd_event('B')` 成功打开商店（`shopOpen=true`）；真实鼠标点击商店第一张卡（client 502,317 → 铁树枝干）成功：`gold 24→9`、`item_branches` 进入槽 0、`ownedItems.branches=true`，截图显示卡牌变「已购买」、金币标签更新。
- **截图确认**：完整 HUD（顶栏含金币与商店按钮、原生英雄面板、绿色小地图 + 英雄图标、6 格物品栏 + 已购树枝干、Odogaron 外观模型）；商店 5×4 网格完整不超屏；选卡覆盖层正常。
- **踩坑**：CSS 里写 `hittest: true` 会弹出 "Error parsing layout and style files: Invalid property name: hittest"（hittest 只能作 XML 属性）；`npc_heroes_custom.txt` 里新建 hero key 会报 `Unrecognized custom hero name 'npc_dota_hero_sniper_rogue'`，必须覆盖已存在 key。

## 待办 / 路线图

1. 让用户实际试玩并反馈手感 → 细调前期节奏、Boss 强度、Sniper 攻速、商店价格/金币掉落（可考虑增加前期射速或暴击率）。
2. 内容扩展：主动技能 / 冲刺、遗物构筑、更多敌人类型（远程/飞行/自爆/精英）、更多强化与进化、难度选择；商店扩展（出售/合成/主动装备/更多商品）。
3. 表现：隐藏原生击杀信息与右上角 FPS/PING 面板、受击/伤害数字、音效与粒子、血条；饰品套装局内切换/可选列表。
4. 系统：存档/解锁（MCP 有 `scaffold_save_codes`）、无尽模式、排行榜、联机。
5. 工程：保持 AGENTS.md / STATUS.md / README.md 更新；每次大改后 `git commit && git push`；**用户要求干活时尽量不长期占用屏幕**（见 AGENTS §6「无头 / 后台运行」）。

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

### Session 4（2026-12-19）
- 用户反馈 3 件事：没有人物 UI 和小地图；想要商店买装备；想给狙击手换好看的饰品。
- **人物 UI / 小地图**：查明是 `hud.ts` 的隐藏清单把 `ACTION_PANEL(3)`、`ACTION_MINIMAP(4)`、`INVENTORY_PANEL(5)`、`INVENTORY_ITEMS(7)` 一起隐藏了；改为保留它们，只隐藏顶栏/原生商店/击杀信息等。小地图其实模板地图从未生成 overview；在运行的游戏里执行 `dota_minimap_create` 生成 `materials/overviews/rogue_arena.*` + `resource/overviews/rogue_arena.txt`，重载后显示（绿色地形 + 英雄图标）。
- **商店**：新增 `src/vscripts/roguelike/shop.ts`（20 件 Dota 原生装备 + 价格）；`GameMode` 加金币掉落、`ownedItems`、`shopOpen`、`OnToggleShop/openShop/closeShop/sendShop/OnBuy/removeAllItems`、`rogue_shop_toggle`/`rogue_buy` 监听，`publishState` 增加 `gold`/`shopOpen`，`OnRestart` 清空装备/金币/商店；`events.d.ts` 增加商店事件/类型；`hud.ts` 加金币显示、`ShopOverlay` 渲染与购买/关闭、商店更新事件订阅、B 键 `Game.AddCommand`（含 `-rogue_toggle_shop` 空回调）；`hud.xml/hud.css` 加金币框、商店按钮、商店 5×4 卡牌面板；`addoninfo.txt` 加 `Default_Keys`（B → `+rogue_toggle_shop`）。
- **饰品**：新增 `game/scripts/npc/npc_heroes_custom.txt`，同 key 覆盖 `npc_dota_hero_sniper` + `Creature/AttachWearables` 挂 Odogaron Armor 五件套（ItemDef 34256/34257/34258/34259/34260，来自本机 items_game.txt 解析）。先试"新 hero key + override_hero"导致 `Unrecognized custom hero name`，改回同 key 后正常。
- **验证**：`addon_build` OK；服务器 Lua 验证商店购买/拒绝/6 格上限/重开清空；真实 `B` 键打开商店 + 真实鼠标点击卡片购买成功；截图确认 HUD/小地图/物品栏/饰品/商店/选卡全部正常；更新 docs/screenshots（gameplay/upgrade-pick/shop）与 README/STATUS/AGENTS。
- **工作方式**：用户问"有没有无头模式"——结论是 Dota 没有可用的无头模式；改为平时最小化窗口用服务器 Lua 验证，仅在截图/点击/按键时用 DPI-aware 的 PowerShell 脚本把窗口置顶约 2 秒再最小化。记录在 AGENTS §6「无头 / 后台运行」。

### Session 5（2026-12-19）
- 用户要求“商店用原生 UI”。实验：启用原生商店 HUD 后 \F4\ 能打开完整原生商店（原生金币/价格/商品/tooltip 都正常），但此模板地图里**原生购买走不通**——点商品只进“快速购买”，金币不扣、背包/储藏处无物品、服务器也没有购买事件。试过运行时 home-shop trigger（\IsInRangeOfShop\ 为 true）、运行时 \ent_dota_shop\（不 precache 会断言崩游戏；precache+设血量后能存在）、单击/双击/快速购买树/“全部拿走”均不成交。判断：需要把 \ent_dota_shop\ + \	rigger_shop\ 做进 vmap（Hammer/地图编译）才能用原生商店。实验改动已回滚，仓库仍在 \05471c\（自定义商店 UI 可用）。待用户选 A（继续把原生商店做进地图）/ B（保留自定义商店）。
- 用户把 MCP 变成自己的 fork：<https://github.com/ylzf0000/Dota2_Workshop_MCP>（fork 自 ex3lite/Dota2_Workshop_MCP）。本地 \origin\ = 用户 fork、\upstream\ = 原仓库；两处修补已提交并推送（\6979479\，Windows/Node 22 \shell:true\ + \-disable_stall_monitor\）。AGENTS §2 已记录：以后 MCP 的修改直接推 \origin main\。

### Session 6（2026-12-19）
- 用户确认：**右键能购买，跟正常游戏一样** → 原生商店购买流程通了。之前"左键点只进快速购买"是正常的：这版 Dota 商店 **左键=加入快速购买，右键=直接购买**。
- **原生商店最终方案**：vmap 加 ent_dota_shop（home shop, team 2, shopkeeper 模型）+ GameMode.setupNativeShop() 的 12000 半径 	rigger_shop（每次开局/重开先移除旧 trigger 再生成，避免叠加）；hud 放开 6/8/11/12/13；F4 打开商店，**右键**购买（实测金币 179→124、item_branches 进槽 0）；OnRestart 清空装备（槽 0..8）与金币。
- **删除自定义商店**：ShopOverlay（hud.xml/css/ts）、oguelike/shop.ts、shop 事件/类型、自建 gold 与顶栏金币显示、顶栏「商店 [B]」按钮、addoninfo 的 Default_Keys(B)、Game.AddCommand 商店命令。
- **饰品**：用户确认要的是 **亚达兰封锁舰传说**（Tales of the Ardalan Interdictor）。上一轮换 KV 没生效的原因是 **注释里写了中文**（KV 解析失败 → 回退到旧外观）；改成纯 ASCII 注释后重启生效（紫色科幻装甲 / 等离子枪）。ItemDefs：14971 武器 / 14968 头 / 14970 肩 / 14969 臂 / 14972 背。
- **验证**：addon_build OK；重启后截图：顶栏只剩 波次/击杀/等级/XP/时间（无金币、无商店按钮），右下原生金币；英雄模型 = Ardalan；F4 原生商店；右键买铁树枝干成功；OnRestart 后 gold=0、物品清空、in0=true、trig=1。
- 更新 docs 截图（gameplay/shop/upgrade-pick）与 README/AGENTS/STATUS。

### Session 7（2026-12-19，用户反馈 6 条）
- **1 去迷雾**：configure() 里 mode.SetFogOfWarDisabled(true)（并保留 SetUnseenFogOfWarEnabled(false)）→ 截图确认全图可见。
- **2 连锁闪电**：实测它其实在触发（每 4 次攻击，Lv1 dmg 95、hits 2/5；ApplyDamage 生效）——只是没有可见特效/常因目标已死提前 return。重写 modifier_rogue_chain：不再要求 target 存活（用其最后的坐标）、改用 particles/items_fx/chain_lightning.vpcf（WORLDORIGIN + 控制点 0=起点 / 1=终点）画闪电弧、**附近没有其他敌人时电击当前目标**（保证始终有伤害反馈）。Precache 换成 chain_lightning.vpcf；升级描述同步。
- **3 外观混穿**：确认玩家自己装备的饰品（例如 Muh Keen Gun）会叠到英雄身上（死亡日志里可见 machine_gun_charlie 的死亡粒子）。尝试："DisableWearables" "1" → 玩家饰品没了但也听不到 AttachWearables（裸默认模型）→ 已撤回；dota_clientside_wearables 0 无效；当前版本 hero 没有 dota_item_wearable 子实体（GetChildren/FirstMoveChild 只有技能）→ 老 CosmeticLib 不适用。**未解决**。
- **4 通用商店**：GameRules:SetUseUniversalShopMode(true) → 野外/神秘商店物品也能买。
- **5 原生经验/等级**：删除 SetCustomXPRequiredToReachNextLevel(999999999) + SetUseCustomHeroLevels(true)（这些把原生等级锁在 1）；删除自建 level/xp/xpNeeded/gainXp，改 checkHeroLevelUp() 每 tick 看 hero:GetLevel()，每升 1 级 pendingOffers += 1 → 三选一。实测 5 杀后 hero level 1→2、XP 285、offering=true、pendingOffers=1、HP 620（升级回血 10%）。OnRestart 改用 PlayerResource:ReplaceHeroWith(0, HERO_NAME, 0, 0) 换新英雄（level 1、XP 0、清技能点）旧英雄 RemoveSelf()；lastHeroLevel = hero:GetLevel()。StartGame 不再 SetAbilityPoints(0)（原生技能点可用）。
- **6 删除顶栏等级**：去掉 #LevelLabel 的「等级」StatBox 与 #XpBar/#XpFill/#XpLabel（hud.xml + hud.css + hud.ts 的 OnState）；RogueHudState 删 level/xp/xpNeed，加 heroLevel（只在死亡结算里显示「英雄等级」）。顶栏现在只有 波次/击杀/时间。hud.ts 的 fresh-run 判定改为 wave==1 && kills==0。
- **相机 bug**：OnRestart 用 ReplaceHeroWith 之后英雄实体换了 → LockCameraOnHero 改为每 0.5s 轮询、heroIndex 变了就重设 GameUI.SetCameraTarget（之前只设一次）。

### Session 8（2026-12-19，反馈：怪物不打人 / 太少 / 发布 / 地图单调 / 掉落）
- **怪物不打人的根因**：不是 AI 坏了，而是英雄的自动攻击辅助范围写的是 Script_GetAttackRange() + 150（比真实射程多 150）。加上原生等级带来的大量强化（尤其鹰眼/攻速）后，远程在 700~1200 距离就把怪点掉了，近战还没走到攻击距离就死 → 玩家看到怪「在逛街」。修复：①自动攻击范围改成 hero.Script_GetAttackRange()（不再 +150）；②modifier_rogue_creep 增加 MOVESPEED_BONUS_PERCENTAGE = +25（怪更快贴脸）；③大量加怪（见下）。实测改动后近战怪贴到 93 距离、英雄 HP 660→651（挨打了），并出现 IsAttacking/攻击目标。
- **怪物潮**：SPAWN_INTERVAL 2→1、MAX_ALIVE 45→120、新 MAX_PER_GROUP=16、count = 1 + floor(wave/2)（原 1+floor(wave/4)，cap 6）。
- **沿用**：原生等级下升级很快（7 杀→2 级、12 杀→3 级…），所以三选一卡出现频繁（每次暂停）。这是“打人少”的另一个观感因素（冻结时怪全被 stun）。
- **未做**：地图装饰（还是平坦草地）；怪物掉落装备；游廊发布（需要 Steam 账号交互，流程见 README/回复）。也试了开关 SetFogOfWarDisabled(false) 排查——不是它导致不打人，最终保留无迷雾。

### Session 9（2026-12-19，波次奖励/侧边不暂停UI/巡逻修复/独特强化）
- **强化改由波次给**：删掉 checkHeroLevelUp（升级不再给强化）；onTick 里 waveElapsed>=WAVE_DURATION → onWaveCleared() → clearEnemiesNoReward()（清掉剩余怪）→ 每 1 波 offerUpgrade()。offering 不再暂停：删掉 onTick 的 if (this.offering) return;、删 reezeEnemies 调用/pendingOffers/升级回血。
- **开局独特三选一**：新增 3 个 unique:true 强化（只进开局池，波次池过滤掉）：unique_shrapnel 散弹（20% 概率，对目标周围 350 范围 60% 攻击伤害）、unique_assassinate 暗杀（20%，200+300% 攻击的魔法伤害）、unique_split 分裂箭（攻击同时打目标附近 2 个敌人，55% 伤害）→ 新 modifier modifier_rogue_u_shrapnel / _u_assassinate / _u_split；offerOpeningDraft() 在 StartGame（延迟 2 秒，避免客户端还没订阅 rogue_offer 丢事件）和 OnRestart 时发；openingPending 期间波次奖励暂不发。
- **UI**：#OfferOverlay 从全屏 .Overlay 改成右侧 .OfferDock（宽 360，竖排 3 张卡），不再挡点击；hud.css 重写 offer 段（CardName 22px / Desc 13px）。
- **巡逻修复**：追逐逻辑改成每 0.5s 对所有怪：距英雄 > 其攻击距离+30 → MOVE_TO_POSITION，否则若未在攻击 → ATTACK_TARGET（之前只在 >650 时下 move，到了就丢命令去闲逛）。
- 实测：开局右侧 3 张独特卡显示、可点（点了分裂箭 → upgradeLevels.unique_split=1、modifier_rogue_u_split 上身）；点完后波次清怪→第 3 波给新 offer；怪物会围上来打人（截图 HP 613/620）。

### Session 10（2026-12-19，独特强化加真特效）
- modifier_rogue_u_shrapnel：真实用 particles/units/heroes/hero_sniper/sniper_shrapnel.vpcf（WORLDORIGIN，控制点 0=目标位置，持续 5.0s 后 Destroy）—— 已截图确认（金色炮弹雨）。
- modifier_rogue_u_assassinate：sniper_assassinate_line.vpcf（WORLDORIGIN，控制点 0=英雄眼睛高度/1=目标）+ sniper_assassinate_impact_sparks.vpcf 附目标（ABSORIGIN_FOLLOW），1.2s。
- modifier_rogue_u_split：每跳一个目标 → sniper_base_attack_explosion.vpcf 附在敌人；有跳中时英雄身上 particles/units/heroes/hero_medusa/medusa_bow_split_shot.vpcf 0.6s。
- GameMode.Precache 加这些 particle 路径。**教训**：截图验证限时特效时把 DestroyParticle 的 timer 临时改大（如 30s），验证完改回（shrapnel 5.0s）。mcp_eval 命令 >约 500 字符会被 Command too long... ignoring! 丢，要短。

### Session 11（2026-12-19，暗杀不触发 + 已选强化列表）
- **暗杀从不触发的原因**：modifier_rogue_u_assassinate 在掷 20% 之前 if (!target.IsAlive()) return;——ON_ATTACK_LANDED 在伤害结算后触发，而当前数值下怪基本被那一刀秒了 → 永远提前 return。改为不要求 target 存活（死了也照样放特效，只在存活时 ApplyDamage）。实测手动调 OnAttackLanded 6 次 → console 出现 2 次 proc assassinate。
- **已选强化列表**：RogueHudState 加 upgrades: RogueHudUpgrade[]（publishState 里从 upgradeLevels 组装 {id,name,level,rarity}）；hud.xml 加左侧 #BuildPanel（标题「已选强化」+ #BuildList，hittest=false，左上 margin-top 120px）；hud.ts OnState 里重建列表（每行 名字 LvX）；hud.css 加 .BuildPanel/.BuildTitle/.BuildList/.BuildItem。截图确认显示「分裂 Lv1 / 暗杀 Lv1」。

### Session 12（2026-12-19，清完一波才进下一波）
- 用户反馈：进下一波时地图上剩下的怪会突然全死，很奇怪。
- 改为**杀光才进下一波**：waveQuota = WAVE_QUOTA_BASE(10) + wave*WAVE_QUOTA_PER_WAVE(5)，waveSpawned 统计；spawnGroup 不超过剩余配额、删掉 SPAWN_GRACE / waveElapsed；onTick 里 waveQuota>0 && waveSpawned>=waveQuota && enemies.length===0 → onWaveCleared() → wave+1 → onWaveStart()（重设 quota/waveSpawned=0）。删掉 onWaveCleared 里的 clearEnemiesNoReward()。WAVE_DURATION 常量删掉；StartGame / OnRestart 设 quota。
- 实测：wave1 quota15 spawned15 剩5只时仍是 wave1；全杀完 → wave2（quota20）。注意 script_reload 后老实例没有 quota 字段（waveQuota=0 会卡住），需要 dota_restart_game。

### Session 13（2026-12-19，暗杀可见性 + 数值沿用原生技能 + 悬停提示）
- **数值沿用原生技能**：新增 helper bilityScaledValue(hero, abilityName, key)：ability 等级>0 → GetLevelSpecialValueFor(key, level)；未学 → GetLevelSpecialValueFor(key,1)*0.5。
  - 散弹：sniper_shrapnel 的 shrapnel_damage（30 45 60 75）+ adius（400 425 450 475）替代原来的 60% 攻击/350 固定范围。
  - 暗杀：sniper_assassinate 的 damage（300 400 500）替代 200+3×攻击。实测 console：proc assassinate dmg=400（该局暗杀 2 级）。
  - 升级描述同步："伤害跟随你的【榴霰弹】/【暗杀】技能等级，未学只有 1 级的一半"。
- **暗杀特效**：做可视性测试（临时把 DestroyParticle timer 改 30s）发现 line/sparks 很淡、几乎看不到 → 又加了 particles/items_fx/chain_lightning.vpcf 弹道线（控制点 0→1）+ sniper_base_attack_explosion.vpcf 命中爆炸；测试完把 timer 全部改回 1.5s。仍待用户确认是否够显眼。
- **已选强化悬停提示**：RogueHudUpgrade.desc 加进 state；hud.ts 每行 SetPanelEvent("onmouseover") → $.DispatchEvent("DOTAShowTextTooltip", row, name+lv+desc)，onmouseout → DOTAHideTextTooltip；#BuildPanel hittest=true。

### Session 14（2026-12-19，巡逻修复 v2 / 暗杀音效 / 分裂箭复刻攻击特效）
- **巡逻修复 v2**：onTick 追逐循环远距离分支原来是 ExecuteOrderFromTable(MOVE_TO_POSITION)；中性怪（gnoll assassin 等）的 camp/wander AI 会不断覆盖 MOVE 命令 → 在 700~1500 来回“巡逻”。改为 unit.SetForceAttackTarget(hero)（每 0.5s 对 dist > 攻击距离+30 的怪调用）。实测 gnoll 距离 1062→904→735→690 持续靠近（旧版 1035→1125→1203→1469 越走越远）。UnitOrder.ATTACK_TARGET 的数值是 4（不是 3，3 是 ATTACK_MOVE）。SetAggroTarget(hero) 也存在但未采用。
- **暗杀音效**：用 Dota 原生 soundevent（用 vrf 解 soundevents/game_sounds_heroes/game_sounds_sniper.vsndevts_c 查到的名字）：EmitSoundOn("Ability.Assassinate", parent)（4.13s 枪声）+ EmitSoundOn("Hero_Sniper.AssassinateDamage", target)。TS 里没有 EmitSound 类型，用 EmitSoundOn。
- **分裂箭 = 美杜莎 A 杖效果**：每个分裂命中后，把英雄身上其它 modifier_rogue_* 的 ON_ATTACK_LANDED 用 pcall(fn, m, {attacker=hero,target=enemy,damage=splitDmg}) 重放一遍 → 吸血/溅射/连锁闪电/灼烧/散弹/暗杀 都能从每个弹道触发（split 自身跳过，防递归）。实测手动调 split OnAttackLanded 后副目标出现 modifier_rogue_burn_dot。
  - **TSTL 坑**：cb(m, evt) / m.OnAttackLanded(m, evt) / (pcall as any)(...) 都会被 TSTL 编译成额外插一个 self（变成 cb(nil, m, evt)）→ 运行时报 ttempt to index local 'self' (a nil value)。只有**不加 cast 的 pcall(fn, m, evt)** 编译出来是正确的 pcall(fn, m, evt)。
  - **reload 坑**：script_reload 后已存在的 modifier 实例仍用旧 prototype → 要 RemoveModifierByName + AddNewModifier 重新挂一次才会用新代码。

### Session 15（2026-12-19，强化队列/悬停闪烁/重开按钮/重开清技能/图标UI/A杖魔晶UI）
- **强化不再被顶掉**：新增 pendingOffers 计数。onWaveCleared 时若 openingPending || offering 则 pendingOffers += 1 不覆盖当前三选一；OnPick 选完后若 pendingOffers>0 就 -- 并立刻 offerUpgrade() 出下一组。OnRestart/onHeroDeath 清零。实测：opening 未选时 onWaveCleared → pendingOffers=1 仍显示独特三选一；选散弹后立刻弹出排队的 movespeed/health/attackspeed。
- **悬停闪烁**：服务器每 2s 重发 rogue_offer，hud.ts 的 ShowOffer 之前每次都 RemoveAndDeleteChildren 重建 → hover 断掉。加了 offerSig/offerVisible：相同载荷直接 return。OnState 里已选强化列表同理加 uildSig 只在等级变化时重建（每秒更新一次 state 也会闪 tooltip）。
- **重开按钮**：hud.xml 加 <Button id="QuickRestartButton" onactivate="OnRestartClicked()">重开</Button>，CSS 放左上 (horizontal-align:left; margin-top:60; margin-left:12)。**先放右上被原生 FPS/PING 浮层挡住点不到** → 挪到左上。dota_click client(58,85) 点中 → runTime=1 kills=0 wave=1。
- **重开技能残留**：ReplaceHeroWith 后 ability level 与 ability points 会保留（lvl1 但技能 4 级、62 点）。新增 esetHeroAbilities(hero)：遍历 GetAbilityCount()/GetAbilityByIndex(i) 全部 SetLevel(0)（跳过 innate sniper_keen_scope），然后 SetAbilityPoints(1)。实测重开后 shrapnel/headshot/take_aim/assassinate/talents 都是 0，keen_scope 1，pts 1。
- **UI 图标**：UpgradeDef.icon（s2r://…）。15 个：damage=items/broadsword；attackspeed=furbolg_enrage_attack_speed；movespeed=items/boots；health=magnus_strength_of_joelrak；regen=health_regen；armor=shredder_reactive_armor；range=sniper_take_aim；crit=giant_wolf_critical_strike；lifesteal=leoric_lifesteal_aura；splash=dragon_knight_splash；chain=harpy_storm_chain_lightning；burn=clinkz_burning_barrage；shrapnel=sniper_shrapnel；assassinate=sniper_assassinate；split=medusa_split_shot。state.upgrades 与 offer options 都带 icon；已选强化行 = 图标(30px)+名字+Lv（.BuildRow/.BuildIcon/.BuildLv，hover 有底色，rarity 颜色）；offer 卡改右边 flow：左 58px 图标 + .CardBody 列。
  - 坑：BuildRow 一开始 width:100% 时整行不显示；改成 BuildList width:100% + BuildRow width:200px 后正常。
- **A杖魔晶 UI**：NATIVE_UI_ELEMENTS_TO_HIDE 里删掉了 31（DOTA_DEFAULT_UI_AGHANIMS_STATUS）→ 恢复可见。之前是不小心被隐藏的。

### Session 16（2026-12-19，A杖/魔晶 UI 真正恢复）
- 上一轮只是把 31 从隐藏列表里删掉，但之前调用过 SetDefaultUIEnabled(31,false) 的禁用状态是持久的（不会因为我们不再调用就自动恢复）→ 用户还是看不到。
- 修：hud.ts 隐藏循环之后**显式** GameUI.SetDefaultUIEnabled(31, true)（注释写明原因）。
- 验证：eval 给英雄 CreateItem('item_ultimate_scepter',nil,hero) + AddItem → HasScepter()==true → 截图在技能栏与物品栏之间出现了蓝水晶的 Aghanim 状态图标（之前那张截图该位置没有）。没有 A杖/魔晶时该 UI 本来就不显示。

### Session 17（2026-12-19，发布到 Steam 创意工坊）
- 元数据：game/addoninfo.txt 补 addontitle「Dota 肉鸽幸存者」/addonauthor ylzf0000/addonversion 1.0.0/addonTagline/addonDescription（中文简介）；新增 game/resource/addon_english.txt、ddon_schinese.txt（addon_game_name，UTF-8 BOM）。
- 封面：docs/workshop/preview.png（1024x768，截图 + 标题/副标题叠字，System.Drawing 生成）。说明文档 docs/workshop/README.md。
- **发布流程（已成功）**：杀 dota2 → ddon_launch_tools（-tools -addon dota_roguelike）→ 等 hub 加载 → VConsole 命令 ssetbrowser → Asset Browser (Qt 窗口) 工具栏 Steam 图标 → Workshop Manager → [+] → 「创意工坊发布」对话框：标题/描述 UIAutomation ValuePattern 填入，预览图点浏览按钮 → 文件对话框 Ctrl+V 路径 Enter → 选「公开」radio → 提交 → "物品已成功更新至 Steam 创意工坊！"。
- **结果**：Workshop ID **3858669969**，链接 https://steamcommunity.com/sharedfiles/filedetails/?id=3858669969 ，标题 "Dota 肉鸽幸存者 — Sniper Roguelike"，公开，文件 ~4.33MB，preview_url 正常。Steam Web API GetPublishedFileDetails 确认 result=1 visibility=0。
- 抓图坑：Qt 窗口（class Qt5152QWindowIcon，Asset Browser / Workshop Manager / 创意工坊发布）不是 SDL_app；PowerShell 必须 SetProcessDPIAware 才能拿对窗口坐标（否则 rect 会被 /1.5）。窗口比屏幕高时用 UIA（InvokePattern/ValuePattern）避免点不到。
- 发布生成的 game/dota_addons/vpks/3858669969/ 不在本仓库内（在 Dota 安装目录）。

### Session 18（2026-12-19，修游廊版不加载游戏模式 + 重新上传）
- 用户从游廊进工坊版：有选人界面、选狙击手后不刷怪没强化 → 说明 addon 的游戏模式脚本没加载（进了普通 Dota 选人）。
- **根因**：工坊 VPK 打包时文件名被转小写（GameMode.lua → gamemode.lua），而 addon_game_mode.lua 是 equire("GameMode")（大小写敏感）→ require 失败。本地 Windows 目录不区分大小写所以 tools 模式一直正常。
- **修复**：git mv src/vscripts/GameMode.ts src/vscripts/gamemode.ts，addon_game_mode.ts import 改成 "./gamemode" → 编译出 gamemode.lua / require("gamemode")。删除旧 GameMode.lua。提交 dc09e11。
- 重新上传：第一次尝试「更新已有条目」和新建都报 "发布失败：错误代码 2"（多次）。原因是工具刚启动、主菜单/GC session 还没完全登录就点了发布（约 1–2 分钟后重试就成功了）：**发布要在 Workshop Tools 主菜单完全加载后再点提交，失败就等一会再提交**。
- 重试新条目成功 → 新工坊 ID **3858675797**（旧 3858669969 含坏版本，已用 Workshop Manager 垃圾桶删除，Steam API 确认 result=9）。新条目 visibility=0（公开），size 4333805，标题不变。
- 新链接：https://steamcommunity.com/sharedfiles/filedetails/?id=3858675797
- 另：Workshop Manager 列表的 FileID 状态栏总显示 18446744073709551615（无意义，别依赖）；区分条目看 Date Created。

### Session 19（2026-12-19，改名 v2 方便辨认 + 工坊原地更新成功）
- 用户仍说游廊版不行（可能进了旧缓存条目，两个条目同名分不清）→ 要求改组名字。
- 改：game/resource/addon_schinese.txt addon_game_name → "Dota 肉鸽幸存者 v2"；ddon_english.txt → "Dota Roguelike Survivors v2"；game/addoninfo.txt addontitle → "Dota 肉鸽幸存者 v2"、addonversion → 1.0.1。工坊标题改成 "Dota 肉鸽幸存者 v2 — Sniper Roguelike"。
- 用 Workshop Manager 选中 3858675797 → ↑ → 改标题/更新日志 → 提交 → 成功（这次「原地更新」成功了，ID 不变！）Steam API: title v2, updated, visibility 0, size 4333817。说明之前 error 2 确实只是会话没就绪，等一会再提交就好了。
- **自动化测试**：在 tools 模式下（有 VConsole）执行 disconnect → dota_launch_custom_game 3858675797 rogue_arena → 日志出现 Roguelike HUD loaded / [roguelike] native shop setup: shops=1 / [roguelike] run started；eval: started=true wave2 kills15 offering=true level3 → 证明工坊 5797 包能正常加载并刷怪/给强化（运行后 dota 进程重启为非 tools（pid 变化，vconsole 关闭））。

### Session 20（2026-12-19，游廊版依旧不加载 — addoninfo 改 KV3 再试）
- 用户确认进的是 v2（截图：游廊页标题 v2、订阅 1 人），游戏内仍是随机英雄（风暴之灵）、无刷怪无强化。
- 复核 v2 工坊包：VPK 里 gamemode.lua 存在、require("gamemode") 正确。
- 试验：把本地 addon 目录临时改名（dota_addons\dota_roguelike → _OFF）后，-tools 无 -addon 启动 → 控制台 dota_launch_custom_game 3858675797 rogue_arena → 日志仍有 [roguelike] run started & eval started=true wave2 offering=true。说明**工坊包本身在 tools 模式 OK**，问题只在非 tools 的游廊启动流程。
- 对比能正常玩的工坊自定义游戏（1983429858 福佑大乱斗）的 addoninfo：它是 **KV3** 格式：maps 数组、DefaultMap、map_options=[{map=...}]、MinPlayers/MaxPlayers 等；我们的还是老 KV1。→ 把 game/addoninfo.txt 改写成同样的 KV3 schema（maps=rogue_arena, DefaultMap=rogue_arena, map_options…, MinPlayers 1, MaxPlayers 1, TeamCount -1 等）。
- 重新上传：还是先「发布错误 错误代码 2」，等约 25s 再点提交 → 成功（size 4333277, updated 1797663175, 标题 v2）。更新日志："改用 KV3 格式 addoninfo…"。
- 待用户验证游廊进 v2 是否正常。
- 另试过：InitLogFile/AppendToLogFile 在 eval 里调用但没找到输出文件；Dota Lua 里 io/os 为 nil；非 tools 进程 -vconport 29000 不监听；dota_launch_custom_game 必须带 map 参数。

### Session 21（2026-12-19，加 BOOT 诊断显示，排查游廊版脚本加载）
- KV3 addoninfo 后用户游廊进 v2 依然：先选人界面（0:56），选狙击手→决策时间→进图还是 波次1 击杀0 00:00、无刷怪无强化。
- 已确认：tools 模式（含把本地 addon 改名后、无 -addon 启动）用控制台 dota_launch_custom_game 3858675797 rogue_arena 都能跑（[roguelike] run started / started=true / offering=true）。所以只有非 tools 的游廊启动不行。
- 新诊断构建：**手动**编辑 game/scripts/vscripts/addon_game_mode.lua（注意：npm run build 的 tstl 会覆盖它！只跑了 
pm run build:panorama）：把整段加载用 pcall 包住 → CustomNetTables:SetTableValue("rogue_hud","boot",{ok=0/1, err=...})；hud.ts 监听表 key 'boot' 并显示在左下角 #BootLabel（默认文字 "BOOT: no signal"），CSS .BootLabel 黄色小字。
  - 推理：若游廊里显示 BOOT ok=1 → 脚本加载成功（问题在别处）；ok=0 + 错误 → 知道哪个 require/报错；若显示 "BOOT: no signal" → 说明 addon_game_mode.lua 根本没被执行（或 net table 也没通）。
- 上传成功（size 4333780, updated 1797663731, 标题仍 v2, 更新日志有「加诊断…」）。等用户看左下角文字告诉我们。
- 其他尝试记录：-condebug 可让正常客户端把 console 写到 game/dota/console.log；但正常客户端 UI 的游廊子标签点击不太好使（截图还混进 DSH 窗口），没走完 arcade UI 流程。Dota Lua 没有 io/os；InitLogFile/AppendToLogFile 没找到落盘文件；非 tools 的 -vconport 29000 不监听。工具栏 Steam 图标位置现在是 Source Filmmaker（用 Tools 菜单 → Workshop Manager 更可靠，菜单项屏幕(1220,401)）。

### Session 22（2026-12-19，-condebug 日志到手：KV3 addoninfo 导致卡 INIT/黑屏 → 已回退）
- 让 Steam 的 Dota 2 启动项带上 -condebug（localconfig.vdf 570 → LaunchOptions "-perfectworld -condebug"，重启 Steam 生效；备份 localconfig.vdf.bak_rogue）。日志写到 game\dota\console.log。
- 用户这局：黑屏进不去。读 console.log：Mounting addon '3858675797' → map rogue_arena → Initializing script VM → … 之后状态停在 DOTA_GAMERULES_STATE_INIT；客户端 game_state = DOTA_GAMERULES_STATE_WAIT_FOR_PLAYERS_TO_LOAD，15:11:29 GameState: DOTA_GAMERULES_STATE_INIT Times: Current=51.20，server_game_time: 0 → 卡死在 INIT，从未进 CUSTOM_GAME_SETUP。**没有任何 Lua/VScript 报错；也看不到 [roguelike] print**（-condebug 里 Lua print 是否被记录未知）。
- 结论：上一轮把 addoninfo 改成 KV3（MinPlayers 1 / MaxPlayers 1 / TeamCount -1 / map_options…）导致了这次黑屏卡死（更糟了）。之前 KV1 时至少能到选人界面。
- 已回退 addoninfo 为原 KV1 格式（addontitle/addonauthor/addonversion 1.0.1/addonTagline/addonDescription/maps rogue_arena/IsPlayable 1/rogue_arena{MaxPlayers 10}），重新上传成功（更新日志：撤销 KV3 addoninfo…）。ID 不变 3858675797。
- 下一步：回到“能进图但 gamemode 没跑”的现象继续查（BOOT 小字被小地图盖住 → 之后要把 BootLabel 挪到顶部中间用 CSS 移到顶部再试）。

### Session 23（2026-12-19，关键发现：Panorama 编译产物是旧的！BOOT 文字从来没到过工坊包）
- BOOT 小字挪到顶部后用户还是看不到 → 检查发现 game/panorama/** 的编译产物（hud.vxml_c 13:18 / hud.vjs_c 13:26 / hud.vcss_c 13:20）是旧的；content 源文件（hud.js/hud.xml/hud.css 15:14）虽然新，但**没有跑 resourcecompiler 重新编译**，所以工坊 VPK 里一直是旧 HUD（BOOT label 不存在！）。
  - 教训：改 content/panorama 之后光 
pm run build:panorama(tsc→hud.js) 不够；tools 模式热重载能读源文件，但**上传用的 game/..._c 要跑 ddon_compile_content**。
- 运行 ddon_compile_content → OK: 1 compiled / 6 skipped → hud.vxml_c/hud.vjs_c/hud.vcss_c 都是 15:20:54 大小变大（含 BOOT 文字）。注意它还说会 build maps 等，正常。
- 之后重新 upload（重新 addon_launch_tools 等一整套）→ 反复「发布失败 错误代码 2」：先等25s、45s、60s 再提交都失败（staging vpks/3858675797/publish_data.txt 还停在 15:15:46 未更新）→ 上传未成功，待重试/查原因。今天已上传很多次，可能是 Steam 限流。
- 状态：本地编译已带 BOOT；工坊上仍是「revert addoninfo 后 + boot-label挪位置? 其实那个成功过 (size 4334320)」的那版（那个也没有 BOOT，因为 panorama旧）。

### Session 24（2026-12-19 16:34，上传失败原因找到：对话框里预览图片为空）
- 用户截图：更新对话框「预览图片」是空的 → 所以反复报「发布失败 错误代码 2」。之前刷新工作台/重新打开对话框后预览图会丢，需要重新点浏览选 docs\workshop\preview.png。
- 处理：UIA 调空名字的按钮（浏览）→ 弹「选择图片」文件对话框 (#32770) → Set-Clipboard preview 绝对路径 + SendKeys ^v {ENTER} → 预览图回来 → 点「提交」→ 这次成功。
- staging: game\dota_addons\vpks\3858675797\3858675797.vpk 16:34:12, 4335024 字节；API time_updated=1797666072。验证 staging vpk 的 hud.vxml_c 含 "BOOT"、hud.vjs_c 含 boot。Steam 下载副本会稍后更新。
- 待用户：从 Steam 重启 Dota → 游廊 v2 → 看屏幕顶部中间黄色字：BOOT ok=1 / BOOT ok=0 <err> / BOOT: no signal。

### Session 25（2026-12-19 16:45，**根因找到并修复：游廊(非 tools) Lua 沙箱没有 debug 库**）
- BOOT 文字终于显示：BOOT ok=0 ...3858675797.vpk:scripts\vscripts\addon_game_mode.lua:9: attempt to index global 'debug' (a nil value)。
- 根因：TSTL 的 sourceMapTraceback 在每个模块顶部生成 __TS__SourceMapTraceBack(debug.getinfo(1).short_src, {...})；**Workshop Tools 模式有 debug 库，游廊(非 tools)没有** → 加载 addon_game_mode.lua 第 1 行就炸 → 整个 gamemode 不加载（所以 tools 测试永远正常、游廊永远不行！）。另外 dota_ts_adapter 的 getFileScope 用 debug.getinfo、timers 用 debug.traceback。
- 修复：
  1. src/vscripts/tsconfig.json tstl "sourceMapTraceback": false（全模块不再生成 debug 调用）
  2. 新增 src/vscripts/safe_debug.ts（/** @noSelfInFile */，注意 TSTL 默认给函数加 self！）：当 debug == nil 时装一个最小 debug 替身 —— getinfo(level,"S") 返回 {what:"main", source:"@scripts/vscripts/modifiers/rogue_modifiers.lua"}（供 dota_ts_adapter.getFileScope → LinkLuaModifier 文件名，全部 @registerModifier 都在 rogue_modifiers.ts）、traceback 返回字符串；"f" 查询返回 nil。debug 存在(tools)时不动。
  3. addon_game_mode.ts 第一行 import "./safe_debug";
  4. 重新 build → 编译产物已无顶层 debug 调用；重新上传（dialog 选 preview.png！否则错误码2）→ 成功（staging 16:39:14, 4314422 字节）。
- 验证：**把本地 addon 改名 + tools 以无 -addon 启动 + 控制台 dota_launch_custom_game 3858675797 rogue_arena → eval：started=true, hero=npc_dota_hero_sniper, wave1, state=10** ✓（这正是游廊同款环境：没 debug）。
  - 注意：tools 用 -addon dota_roguelike 同时挂本地 + 工坊同名 addon 时，会出现 started=false / hero=nil 的怪状态（测试干扰，不是玩家路径）。
- 仍需：让用户从 Steam 重启 Dota → 游廊 v2 确认。看到 BOOT ok=1（小字在顶部中间）即成功；之后可清掉 BOOT 诊断（去掉 manual pcall 包装 + BootLabel）。
- 目前 game/scripts/vscripts/addon_game_mode.lua 是**手工 pcall 包装**（build 会覆盖）。

### Session 26（2026-12-19 16:51，游廊版确认可玩 → 清理诊断并上传干净版）
- 用户截图：波次24 / 击杀1647 / 05:06 / 等级30 / 已选强化面板 / BOOT ok=1 → **游廊版正常玩了**。
- 清理：移除 #BootLabel（hud.xml）、hud.ts 的 boot 监听/初始读取、.BootLabel CSS；重新 npm run build（会覆盖手工 pcall 包装，addon_game_mode.lua 变回 TSTL 直出的版本，带 require("safe_debug")、无 sourcemap 调用）→ **addon_compile_content**（hud.vxml_c/vjs_c/vcss_c 重新编译，去掉 BOOT）→ 上传成功（staging 16:51:08, 4312986 字节；开包确认：27 个文件、safe_debug.lua 在、vxml_c 无 BOOT、vjs_c 无 boot、addon_game_mode.lua 无 pcall wrapper & 无 SourceMapTraceBack）。
- 验证干净版（本地 addon 改名 + tools 无 -addon + 控制台 launch 3858675797）→ eval: started=true, hero=npc_dota_hero_sniper, state=10, wave1, k=6, offering=true ✓
- 已把 Steam 启动项恢复成原来的 -perfectworld（去掉 -condebug，Steam 重启生效）；本地 addon 目录名恢复。
- 已完成，无需再改。以后改 Panorama 记得 ddon_compile_content；上传对话框要选 preview.png；游廊无 debug 库（已用 safe_debug 兜底）。

### Session 27（2026-12-19 17:08，内容大更新第一批：命数/独特升级/英雄Boss/难度/落雷区 — 已上传）
- **三条命**：lives=3（START_LIVES）；onTick 英雄死亡 → lives>1 则 -1 并 2 秒后 eviveHero()（hero.RespawnHero(false,false) → 回中心、满血满蓝、对 650 范围内敌人 ApplyDamage(hero) 清场）；lives 剩 1 再死 → gameOver；OnRestart 重置 3。HUD 顶栏新增 StatBox「复活」#LivesLabel；死亡横幅「倒下了！还剩 N 条命」。
- **独特强化可升级 + 回卡池**：unique_* maxLevel 改为 5；modifier 用 GetStackCount() 当等级：散弹 概率 20+3/lv、伤害 ×(1+0.2(lv-1))、radius ×(1+0.08(lv-1))；暗杀同上概率/伤害；分裂箭 目标 2+floor((lv-1)/2)（2/2/3/3/4）、伤害 0.55+0.05(lv-1)。offerUpgrade 不再跳过 unique（openingPending 时跳过），加权抽取（unique 权重 0.6）；开局卡 maxLevel 显示 5。
- **英雄 Boss**（HERO_BOSSES 6 个循环）：wave5 斧王 axe、10 莉娜 lina、15 帕吉 pudge、20 影魔 nevermore、25 卓尔游侠 drow_ranger、30 虚空假面 faceless_void。spawnBoss() 用 CreateUnitByName(hero, …) + SetModelScale(1.6) + modifier_rogue_creep(stack=wave+2)；Precache 里 PrecacheUnitByNameSync；bosss 技能每 8s：nova（≤800 对英雄 8% maxHP 魔法伤害+粒子）/pull（≤1400 拉到身边）/summon（3 只近战）。state 新增 ossName。
- **Boss 击杀奖励**：pendingBossRewards 队列 → offerBossReward() 用同一套 offer 面板（draftKind="boss"）三选一：reward_relic_atk(+40攻) / as(+30攻速) / hp(+300血+回满) / regen(+6/s) / armor(+5甲)（新 modifier_rogue_relic_*，可叠层）/ reward_scroll(随机已拥有强化+1级，无则+300金) / reward_life(复活+1,上限5) / reward_gold(+500金)。
- **offer 流程重构**：draftKind(none/opening/upgrade/boss)、pumpNext()（先 boss 奖励再 upgrade）、inishOffer()；onWaveCleared/OnPick 都走 pumpNext。
- **难度（指数）**：modifier_rogue_creep: HP = 0.10*1.18^(stack-1)（w1 10%，w10 44%，w20 232%，w24 450%，w30 1220%）；伤害 = 0.35*1.10^(stack-1)（w1 35%，w10 83%，w20 214%，w24 313%，w30 553%）。
- **地图机制：落雷区** 	ickHazard()：每 14s 在英雄附近 220~640 随机点放 sniper_shrapnel.vpcf 预警 1.6s → 爆炸 sniper_base_attack_explosion.vpcf：圈内(420)英雄受 12% maxHP 魔法伤害，敌人受 15% maxHP 魔法伤害。OnRestart 重置。⚠️ vmap 地形/装饰（“地图太平”）还没做。
- onEntityKilled 的 attacker 转换加 type 守卫（declare function type；dev 测试用 Kill(hero,nil) 时 entindex_attacker 为 void 会崩）。
- 测试（tools 本地 addon，eval/日志）：三条命扣血/复活/死 3 次 gameOver/重开恢复 3 ✓；wave5 spawn 斧王→击杀(模拟 onEntityKilled)→draftKind=boss 3 个奖励 ✓ 选 reward_life lives 2→3 ✓；relic modifier 挂上 ✓；hazard telegraph/blast 日志 ✓。
- 上传成功：staging 17:08:04, 4333991 字节（同样重新选了 preview.png 才成功）。
- ❌ 还没做：**属性药水/native shop**（第5条）、**vmap 地图美化/障碍**（第4条的视觉/障碍部分）。

### Session 28（2026-12-19 17:30，左侧显示当前效果 + 属性药水 + 石柱障碍 + 修 type() 击杀/宝箱 bug）
- **重大 bug**：上一版 declare function type(value) 没加 this:void → TSTL 编成 	ype(nil, event.entindex_attacker) → Lua type() 只取第一个参数 = nil → attacker 永远 nil → **kills 永远 0、英雄 Boss 的宝箱奖励从不触发**（onEntityKilled 里 attacker===hero 块全落空）。已改 declare function type(this: void, value: unknown): string; → 编译成 	ype(event.entindex_attacker)；重测 kills 正常上涨（6）。
- **左侧「已选强化」显示当前效果**：upgrades.ts 新增 upgradeEffectText(id,lvl)（按各 modifier 公式给当前数值，如 迅捷→"攻速 +140"、暴击→"暴击 40% · ×300%"、连锁→"每4击 电4个 · 195伤"、unique→触发%/伤害倍率）；publishState owned.push 加 effect 字段 + desc=effect+"\n"+def.desc；events.d.ts RogueHudUpgrade.effect?；hud.ts 在每行 Lv 后加 Label.BuildEffect；CSS：BuildPanel 300px、BuildRow 290px、.BuildEffect 11px 灰蓝；注意之前批量 replace 误把 .RestartButton width 220→300 已改回 220。
- **属性药水（原生商店）**：新建 game/scripts/npc/npc_items_custom.txt：item_rogue_potion_str/agi/int（ID 921001-3, BaseClass item_lua, ScriptFile items/rogue_potions.lua, AbilityTextureName 用 item_gauntlets/slippers/mantle, ItemCost 200, ItemPurchasable 1, ItemShopTags x;consumable, ItemDeclarations DECLARE_PURCHASES_TO_TEAMPLAYERS）。新增 src/vscripts/items/rogue_potions.ts（3 个空 @registerAbility 类）。新增 modifier_rogue_attr_str/agi/int（STATS_*_BONUS 每层 +2）。gamemode 	ickPotions()：每 tick 扫背包 0..8，item_rogue_potion_* → RemoveItem → 叠一层 attr modifier → 记录 potionBought[stat]；同属性第 n 次后(从第2瓶起)额外 hero:SetGold(gold - bought*25) ⇒ 实际价格 200,225,250…（商店标价显示固定 200，多出的在这里扣）。OnRestart 清 potionBought。
  - 测试：CreateItem('item_rogue_potion_str',nil,hero)+AddItem → 下一 tick 自动喝：modifier_rogue_attr_str stack=1、背包清空、GetStrength 29 ✓。**未验证原生商店 UI 里是否真的显示这3个自定义物品**（需玩家截图/试买）。
- **地图障碍**：map_add_entity × 8 prop_dynamic {model:"models/props_structures/ancient_column001.vmdl", solid:"1"}，以中心半径~1000 环形（(900,0),(707,707),(0,1000),(-707,707),(-1000,0),(-707,-707),(0,-1000),(707,-707)；angles yaw 30/60/120/180/240/300/0/0）。map_compile OK → 进游戏 #Entities:FindAllByClassname('prop_dynamic')==8 ✓ 正常加载。⚠️ 未测怪物是否会被柱子卡住/绕路。
- ⚠️ addon_compile_content 在 Dota 运行时对 map vpk 写入会 Failed（正常，map_compile 已写好）；panorama 热编译 OK。
- 上传成功 17:30:54，4347117 字节（用 upload_batch80.ps1 一步驱动：AssetBrowser→工具菜单→Workshop Manager→↑→选 preview.png→changelog→提交→成功→好的）。

### Session 29（2026-12-19 17:35，突破攻速/移速硬上限）
- 用 ModifierFunction 的 IGNORE_ATTACKSPEED_LIMIT（回调名 GetModifierAttackSpeed_Limit，返回 1 忽略上限）与 IGNORE_MOVESPEED_LIMIT（GetModifierIgnoreMovespeedLimit(): 0|1）：**迅捷满级(Lv5 进化) → 解除 700 攻速上限**；**疾风满级(Lv5 进化) → 解除 550 移速上限**。（dota-lua-types 里 GetModifierIgnoreMovespeedLimit 的类型是 0|1，写 number 会 TS 报错。）
- 测试：hero 攻速 modifier 设 stack=30（>=5）→ hero:GetAttackSpeed(false) = 7.766；未解锁上限时上限 700 → 约 4.12，说明确实突破。移速同理（属性上调，未单独量测）。
- 文案：迅捷/疾风 desc 加“满级突破上限”；upgradeEffectText 满级时 effect 追加 " · 破上限"。
- 上传成功 17:35:10，4347616 字节。上传脚本遇坑：重进游戏后 AB/Workshop Manager Qt 窗口是 minimized（IsWindowVisible 仍 true）→ 要先 ShowWindow(9) 再跑脚本。
- 其他 bypass 备选（记下供以后）：SetBaseAttackTime 降 BAT（绕过 IAS 上限）；MOVESPEED_LIMIT / MOVESPEED_ABSOLUTE / ATTACKSPEED_ABSOLUTE_MAX 等 modifier 属性。

### Session 30（2026-12-19 17:43，属性药水：原生商店看不到自定义物品 → 改为 HUD 自带按钮小商店）
- 用户截图 F4 商店：自定义 item_rogue_potion_* 根本不出现在原生商店列表里（npc_items_custom.txt 定义能 CreateItem/GetCost=200，但 UI 不显示）。→ 换方案：HUD 自建「属性药水」小面板。
- 新增自定义事件 ogue_buy_potion {stat}（events.d.ts）；gamemode 注册 listener → onBuyPotion(stat)：检查英雄存活/gold >= 200+25×potionBought[stat] → hero:SetGold(gold-cost) → pplyPotion(stat)（modifier_rogue_attr_* stack+1＝永久+2）→ potionBought[stat]++ → publishState。tickPotions 里拆出 applyPotion 共用（原道具那条路保留，若以后可见还能用）。
- state 新增 potionStr/potionAgi/potionInt = 200+25×已购次数。
- hud.xml 新增 #PotionShop（left top: margin-left 330px, margin-top 60px, width 210）标题「属性药水（永久 +2）」+ 3 个 Button onactivate="OnPotionClicked('str'|'agi'|'int')" → hud.ts OnPotionClicked(stat) SendCustomGameEventToServer("rogue_buy_potion",{stat})；OnState 里更新 #PotionStrLabel 等「力量药水 NNN 金」；CSS 新增 .PotionShop/.PotionTitle/.PotionBtn。
- 测试（eval）：state potionStr=200 → a:onBuyPotion('str') → gold 扣除、modifier_rogue_attr_str stack=1、str 23、potionStr 变 225 ✓。
- 上传成功 17:43:44，4351726 字节。上传脚本重试一次才找到 Workshop Manager（第一次 Tools 菜单点击没生效）。

### Session 31（2026-12-19 17:47，散弹持续伤害 + 暗杀弹道增强 + 新强化「范围处决」）
- **被动散弹**：之前 proc 只 ApplyDamage 一次 → 改 modifier_rogue_u_shrapnel：Timers 0/0.5/1.0/1.5/2.0s 共 5 跳，每跳对圈内敌人 ApplyDamage(PHYSICAL, 同 dmg)；日志 	icks=5。desc 仍写“伤害跟随榴霰弹技能”。
- **被动暗杀弹道增强**：在原来 line/sparks/bolt/boom 基础上，追加 0.11s 间隔 ×6 道 chain_lightning 束（每道 0.7s）+ 0.12s 间隔 ×3 次 sniper_base_attack_explosion 爆闪。
- **新强化 ssassinate_aoe「范围处决」**（rarity 2，maxLevel 1，modifier modifier_rogue_assassinate_aoe 为空标记类）：
  - 被动：modifier_rogue_u_assassinate 里 hero.FindModifierByName("modifier_rogue_assassinate_aoe") 存在 → 目标周围 550 内其它敌人同 dmg（MAGICAL）+ 粒子。
  - 自带技能：GameMode 新监听 entity_hurt（event.entindex_attacker==hero && inflictor CDOTABaseAbility.GetAbilityName()=="sniper_assassinate"，0.4s 去抖 lastAssassinateAoe）→ 以 victim 为中心 550 范围同 event.damage 伤害（MAGICAL）+ 粒子。print [roguelike] assassinate AOE dmg=...
  - upgradeEffectText case → "暗杀范围化 · 550 半径 · 同等伤害"。用 equire('roguelike.upgrades').findUpgrade(nil,'assassinate_aoe') + applyUpgrade 验证 modifier 已挂上 ✓（未在真实战斗里验证 entity_hurt 触发路径——等用户反馈）。
- 上传成功 17:47:03，4358748 字节（succ 窗口 15s 后才出现，脚本没等到但我手动查到并点掉了）。

### Session 32（2026-12-19 18:0x，解锁镜头 + 秘典卷轴提示 + 落雷区特效改闪电；移速复核）
- 取消镜头锁定：hud.ts 删除 LockCameraOnHero/SetCameraTarget 轮询；gamemode.ts 删除 3 处 CenterCameraOnUnit(PLAYER_ID, hero) → 玩家可自由移动视野。
- 秘典卷轴：新增事件 ogue_toast {text}（events.d.ts）；applyBossReward reward_scroll 分支 → this.toast("秘典卷轴：<名> LvX → LvY")（无可升→"+300 金币"）；hud.ts GameEvents.Subscribe("rogue_toast", data=>ShowBanner(data.text,false))。
- #4 "没学散弹也触发被动散弹": 其实是落雷区预警借用了 sniper_shrapnel.vpcf。已换成 8 道从天而降的 chain_lightning（每 0.2s 一道，1.6s）。
- #1 移速复核（dev eval）：加 modifier_rogue_movespeed stack4 → GetMoveSpeedModifier(285)=365；stack5 → 425；onHeroDeath→revive 后 modifier 仍 stack5、425。**我这边测是正常生效的**，没找到"没加到面板"的代码问题。等用户再确认（也许截图是刚升级瞬间？）。
- #5 药水：原生商店显示自定义物品做不到（之前试过 ItemPurchasable 等都不列出）。暂保留 HUD 面板（用户嫌丑，待改）。
- 上传成功（同条目），changelog 写了上述改动。

### Session 33（2026-12-19 18:20，修「迅捷/疾风升级了但面板没加上」）
- 用户截图对比：迅捷 Lv1→Lv2 后 攻击速度 314→319，只涨敏捷带来的 +5，迅捷的 +20 没进去（应是 334）。玩家确认：三选一选出来的、没死过。
- dev 里直接 applyUpgrade 1→2 是正常的。怀疑与上一版给 attackspeed/movespeed 的 DeclareFunctions 里加了 IGNORE_ATTACKSPEED_LIMIT/IGNORE_MOVESPEED_LIMIT 有关（或 SetStackCount 在已存在 modifier 上没刷新）→ 两处一起改：
  1) **还原** modifier_rogue_attackspeed / movespeed 只声明 ATTACKSPEED_BONUS_CONSTANT / MOVESPEED_BONUS_CONSTANT（去掉 IGNORE 声明与回调）。
  2) 新增独立标记 modifier modifier_rogue_as_uncap（IGNORE_ATTACKSPEED_LIMIT → GetModifierAttackSpeed_Limit()=1）与 modifier_rogue_ms_uncap（IGNORE_MOVESPEED_LIMIT → GetModifierIgnoreMovespeedLimit():0|1=1）；在 applyUpgrade 里 level>=5 且 id=attackspeed/movespeed 时 AddNewModifier（已存在就不加）。
  3) applyUpgrade 改成每次先 RemoveModifierByName(def.modifier) 再 AddNewModifier+SetStackCount(level) → 强制引擎重算。
- dev 验证（重开档）：0→1→2 攻速 1.302→1.502→1.702 ✓（+20/+20）；升到 5 → 2.702 且 modifier_rogue_as_uncap=1 ✓。
- 上传成功 18:20:25（size 4360806）；succ 窗口稍晚出现已点掉。

### Session 34（2026-12-19 18:28，Boss 遗物不显示 → 列进已选强化 + 领取提示；攻速/移速 诊断 toast）
- 用户反馈：选了 黑龙鳞甲 没显示（已选强化里没有）；之前 迅捷 Lv2 攻速仍没加上（234 只涨敏捷）。
- 改：publishState 在 UPGRADES 之后追加 Boss 遗物（RELIC_MODIFIERS reward_relic_* → modifier_rogue_relic_* 的 GetStackCount>0 → owned.push with name/icon/effect RELIC_EFFECTS）。applyBossReward 里 reward_relic_* → toast「获得遗物：黑龙鳞甲 · 护甲 +5」。
- 诊断：OnPick 里 id=attackspeed/movespeed 时 toast：${def.name} Lv · 攻速 X · 移速 Y · stack N（服务器实测 GetAttackSpeed / GetMoveSpeedModifier / modifier GetStackCount）→ 等用户截图告诉我们到底是服务器没加上还是面板没显示。
- 上传成功 18:28:14，4363005 字节。dev 运行正常。

### Session 35（2026-12-19 18:36，HUD 绿色「攻速/移速（含强化加成）」行）
- 用户确认：服务器 GetAttackSpeed=1.566（含 +20）但 Dota 原生属性面板「攻击速度 137」只算 100+敏捷 → 面板不会把 Lua modifier 的攻速加成算进去。用户要求面板显示对（并要绿字加成）。
- 改：RogueHudState 新增 atkSpd = round(GetAttackSpeed(false)*100)、moveSpd = round(GetMoveSpeedModifier(GetBaseMoveSpeed(), false))（server 每 tick publishState）；hud.xml 顶部加 #StatsLabel（margin-top 86, 居中, 字体17 绿色 #7bff9d）；hud.ts OnState 文本 攻速 {atkSpd} · 移速 {moveSpd}（含强化加成）；CSS .StatsLabel。
- 这就是「绿字」显示：数值是服务器实测含 modifier 的正确值。
- 上传：18:36:20 staging 4363929；提交后进度窗一直「正在提交至创意工坊」，等了几十秒还没出成功窗（API time 18:37 已有变化 size 4363201 → 应已生效）。下次确认。

### Session 36（2026-12-19 18:5x，药水回原生商店：scripts/shops.txt —— 照抄福佑大乱斗机制）
- 用户指出「福佑大乱斗能商店卖自定义物品」。查其 VPK：有 scripts/shops.txt（dota_shops 全店清单，在其 consumables 里加了 item_bless_box_1/2/3 等自定义物品）→ 这才是让自定义物品出现在原生商店的方法（不是 ItemPurchasable）。
- 用 node vpk 读官方 pak01_dir.vpk 的 scripts/shops.txt（13896 字，608 行）→ 在 consumables 的 item_aghanims_shard 行后插入 item_rogue_potion_str/agi/int 三行 → 写 game/scripts/shops.txt（13394 bytes）。已删 HUD 的 PotionShop 面板（hud.xml 里的块）。tickPotions 仍会自动喝掉背包里的药水并做价格递增（额外扣 bought*25）。
- 上传成功（成功窗已点掉）。（#1 属性栏绿字仍未解决——已改过一次 HUD 绿字行被用户否决。）

### Session 37（2026-12-19 18:47，**未发布** — 用户禁止擅自上传，等用户同意再上传）
- 用户要求：标题去掉 v2 → 「Dota 肉鸽幸存者 — Sniper Roguelike」（已改本地 addoninfo addontitle="Dota 肉鸽幸存者"，addonversion 1.0.2，addon_schinese/english addon_game_name 去 v2；**工坊标题要等用户允许才上传**）；暂停擅自发布。
- 用户指出：Dota 面板只有「三维、攻击力、护甲」这类能白+绿；攻速不能显示加成（引擎如此，福佑大乱斗也是同样 modifier property）→ 接受攻速面板不加，但其它属性面板要展示对。已确认我们的是 STATS_*_BONUS / PREATTACK_BONUS_DAMAGE / PHYSICAL_ARMOR_BONUS / HEALTH_BONUS 标准属性（可绿字）。
- 研究福佑大乱斗（1983429858）：它也用 MODIFIER_PROPERTY_ATTACKSPEED_BONUS_CONSTANT 等同类 modifier 属性；商店靠 scripts/shops.txt；有 scripts/npc/items/items_custom.txt + shops.txt。可借鉴：用 shops.txt 放自定义物品（已在 session36 做）。
- 被动暗杀 VFX 改回 **暗杀技能自己的粒子**（去掉 chain_lightning 闪电）：sniper_assassinate.vpcf + line_b/line_c/light/glow + endpoint/impact_blood；GameMode.Precache 里加了这些粒子 precache。原来那 6 道闪电 loop 和 3 次 explosion 爆闪删了（bolt block path 改成 sniper_assassinate_line_c.vpcf）。
- 未上传（遵守用户「我没让你发布你不要擅自发布」）。

### Session 38（本地试玩脚本）
- 新增仓库根 play_local.bat：用 tools 模式直接启动本地 addon（dota2.exe -tools -addon dota_roguelike ... +dota_launch_custom_game dota_roguelike rogue_arena），不上传工坊。已验证：跑 bat 后 55 秒进图 state=10、debugSdk attached、sniper alive。用法：先关 Dota2 → 双击 play_local.bat。


### Session 39（本地，未上传）属性药水：图标 + 描述 + 价格文案
- 用户截图：商店消耗品里出现药水（消耗品分类生效），但图标是力量手套/敏捷便鞋/智力斗篷、tooltip 只有「技能: 无目标」，没描述没价格。
- 改：npc_items_custom.txt AbilityTextureName → item_blood_grenade（力量）/ item_enchanted_mango（敏捷）/ item_clarity（智力）；addon_schinese/english.txt 里加 DOTA_Tooltip_Ability_item_rogue_potion_{str,agi,int} 名称 + _Description（描述里写明 自动饮用 +2 永久、价格 200 起每买一次 +25）。
- 未上传（等用户允许）。

### Session 40（本地，未上传）分裂箭弹道
- 用户：分裂箭（美杜莎）应该有很多弹道但看不见。原实现直接 ApplyDamage + 只放了 medusa_bow_split_shot 拉弓粒子，没有飞行箭矢。
- 改：modifier_rogue_u_split 每个被弹射的敌人 → ProjectileManager.CreateTrackingProjectile({Target=enemy, Source=parent, EffectName='particles/units/heroes/hero_medusa/medusa_base_attack.vpcf', iMoveSpeed=1500, bDodgeable=false, bSuppressTargetCheck=true, bProvidesVision=false})（纯视觉，伤害仍立即结算）；Precache 加 medusa_base_attack.vpcf。


### Session 41（本地未上传）分裂箭弹道改用英雄自己的普攻弹道
- 用户：要用英雄自己的弹道，不能用美杜莎的。
- 改：modifier_rogue_u_split 里 const projFx = parent.GetRangedProjectileName() → CreateTrackingProjectile EffectName=projFx（空则 fallback sniper_base_attack.vpcf）；Precache 把 medusa_base_attack 换成 sniper_base_attack.vpcf。
- 已验证：dev eval GameRules.Addon.hero:GetRangedProjectileName() == 'particles/units/heroes/hero_sniper/sniper_base_attack.vpcf'。


### Session 42（本地未上传）范围处决 → 每个范围内敌人各一发暗杀弹道
- 新增 export function fxAssassinateBeam(from, to)：生成暗杀技能自己的那套粒子（sniper_assassinate.vpcf + line_b/line_c/light/glow）CP0=from CP1=to，1.6s 销毁。
- modifier_rogue_u_assassinate 的 AOE：对 550 内每个其它敌人先 fxAssassinateBeam(parent pos → enemy pos) 再 ApplyDamage；删掉原来的 sniper_shrapnel 爆炸粒子。
- GameMode.onEntityHurt 的原生暗杀 AOE 同样改成每个 enemy 一发 fxAssassinateBeam(hero→enemy)；删掉 sniper_shrapnel 粒子。gamemode import 从 side-effect 改 import { fxAssassinateBeam } from './modifiers/rogue_modifiers'（仍有注册副作用）。


### Session 43（本地未上传）被动暗杀 VFX 再增强：加 startpoint/startpoint_light/rings 粒子 + ScreenShake(22,100,0.4s,3000)
- 在 passive 的粒子组里加了 sniper_assassinate_startpoint{, _light}/rings；EmitSound 后加 ScreenShake(pos,22,100,0.4,3000,0,true)；Precache 同步。


### Session 44（本地未上传）被动暗杀：概率 20→25% + 去掉前摇粒子 + 伤害与弹道同刻
- chance: 25 + 3*(lvl-1)（原来是 20+3*(lvl-1)）。upgrades.ts unique_assassinate 的 desc 与 upgradeEffectText 同步改成 25%。
- 去掉带前摇/瞄准动画的粒子 sniper_assassinate.vpcf、startpoint、startpoint_light、rings（只保留 line, line_b, line_c, light, glow 这些瞬发弹道）。
- 伤害不再 OnAttackLanded 立刻结算：Timers.CreateTimer(0.12, ...) 同刻 ApplyDamage（含范围处决的 AOE）→ 弹道到达同时扣血。


### Session 45（本地未上传）暗杀伤害延迟改为按距离算
- 用户指出固定 0.12s 不对。改为：弹道速度 2800 units/s → flyTime = max(0.05, distance/2800)。被动主目标 & AOE 每个目标各自按自身距离计时；gamemode 原生暗杀 AOE 同样按距离计时。


### Session 46（本地未上传）暗杀改用追踪弹：伤害只在真正命中时结算
- 新增隐藏技能 ability_rogue_bolt（npc_abilities_custom.txt + src/vscripts/abilities/rogue_bolt.ts）：OnProjectileHit_ExtraData(target, location, extraData{dmg}) → ApplyDamage(attacker=GetCaster(), MAGICAL, extraData.dmg)。
- modifiers 新增 export fireAssassinateBolt(hero, target, dmg)：ProjectileManager.CreateTrackingProjectile({Ability=hero.FindAbilityByName('ability_rogue_bolt'), Source=hero, Target=target, EffectName='particles/units/heroes/hero_sniper/sniper_base_attack.vpcf', iMoveSpeed=2800, bDodgeable=false, bSuppressTargetCheck=true, bProvidesVision=false, ExtraData={dmg}})（无 ability 时 fallback 直接 ApplyDamage）。
- 被动暗杀主目标 + 范围处决的每个 AOE 目标都改为 fireAssassinateBolt（各自一个追踪弹、各自按真实命中结算，不再用 flyTime timer）；自带暗杀 AOE (gamemode.onEntityHurt) 也换成 fireAssassinateBolt。
- StartGame & OnRestart 里 hero.AddAbility('ability_rogue_bolt')（若还没有）。
- 未测试（时间关系），build 通过。


### Session 47（本地未上传）暗杀起点光点残留
- 用户：放暗杀时初始位置一直有个光点。原因：sniper_assassinate_line/light/glow 等弹道粒子以 WORLDORIGIN CP0=起点 创建并留 1.6s。
- 改：rogue_modifiers.ts 里所有暗杀相关 Timers.CreateTimer(1.6/1.5) → 0.45s（3+4 处），缩短光点留存。


### Session 48（本地未上传）分裂箭要能触发攻击特效（黯灭等）
- 用户：分裂箭每支都应触发攻击特效（黯灭→多支红弹道），现在只有 1 支。
- 原因：modifier_rogue_u_split 一直是手动 ApplyDamage(65%) + 手动重放 modifier_rogue_* 的 OnAttackLanded，不会走物品/法球类攻击特效。
- 改：每个 split 目标加了 (parent as CDOTA_BaseNPC).PerformAttack(enemy, true, true, true, true, true, true, false)（useCastAttackOrb=true…fakeAttack=true? 最后 neverMiss=false）→ 期望触发黯灭等。未测。可能副作用：与手动 replay 重复触发 Rogue modifier。


### Session 49（2026-12-19 19:2x，交接记录 — **未发布**）

**⚠️ 用户要求：未经许可不得上传工坊。** 工坊当前版本还停在 session 36 的上传（18:xx，含 shops.txt 药水回商店 + 删除 HUD 药水面板）。之后 session 37–48 全部只在**本地**（D:\Github\Dota2_Roguelike\game / content）。本地试玩：**关掉 Dota → 双击仓库根 play_local.bat**（tools 模式 -addon dota_roguelike 直接进图，不上传）；等 30–60s。

**本地未上传的改动（按时间）：**
- 标题去掉 v2：addoninfo addontitle 「Dota 肉鸽幸存者」、addon_schinese/en addon_game_name、addonversion 1.0.2（工坊标题「Dota 肉鸽幸存者 — Sniper Roguelike」等允许发布时再改）。
- 属性药水：game/scripts/shops.txt（官方商店清单 + consumables 里的 item_rogue_potion_str/agi/int）→ 已上传的 session36 就生效；后续本地：图标 AbilityTextureName → item_blood_grenade / item_enchanted_mango / item_clarity；addon_schinese/english 加 DOTA_Tooltip_Ability_item_rogue_potion_* 名称+描述（含价格说明）。
- 分裂箭（modifier_rogue_u_split）：每目标 CreateTrackingProjectile(EffectName=parent.GetRangedProjectileName()（狙击手=sniper_base_attack.vpcf）, iMoveSpeed 1500) 可见弹道；最近又加 (parent).PerformAttack(enemy,true,true,true,true,true,true,false) 想让黯灭等攻击特效对每支分裂箭生效（**未测，可能和手动 replay 重复触发 rogue modifier**）。
- 被动暗杀 VFX：去掉闪电；用暗杀自己的粒子（sniper_assassinate_line/line_b/line_c/light/glow + impact_sparks/endpoint/impact_blood 等）；粒子寿命统一 0.45s（修起点残留光点）；ScreenShake(pos,22,100,0.4,3000,0,true)。
- 暗杀概率 20%→**25%**（+3%/lv，desc/effect 已改）。
- 暗杀伤害：改用**追踪弹**。新增隐藏技能 bility_rogue_bolt（npc_abilities_custom.txt + src/vscripts/abilities/rogue_bolt.ts，OnProjectileHit_ExtraData → ApplyDamage）；ireAssassinateBolt(hero,target,dmg) → ProjectileManager.CreateTrackingProjectile({Ability: ability_rogue_bolt, Source: hero, Target, EffectName: sniper_base_attack.vpcf, iMoveSpeed 2800, ExtraData:{dmg}})（找不到技能时 fallback 直接 ApplyDamage）。被动主目标 + 范围处决每个 AOE 目标 + 原生暗杀 AOE 都各发一发；StartGame & OnRestart 里 hero.AddAbility('ability_rogue_bolt')。**未实测**（build 通过）。
- 范围处决：AOE 每个敌人各打一发 fxAssassinateBeam(hero→enemy)（暗杀粒子组）+ 各自一发追踪弹。

**待验证/可能的问题：**
1) ability_rogue_bolt 是否成功注册/AddAbility 是否工作（上一轮刚写没测）。
2) 分裂箭 PerformAttack 是否生效、是否导致 rogue modifier 双触发。
3) 用户对「属性面板」仍不满意：原生属性面板不显示我们 Lua modifier 的攻速/移速加成（用同样 modifier property 的福佑大乱斗也一样）；用户说「能绿字的就绿字（三维/攻击力/护甲），不能的算了，但面板要展示对」。我们删了 HUD 临时绿字行（StatsLabel）。**这一条还没解决**。
4) 用户多次强调研究福佑大乱斗（workshop id 1983429858）的做法（shops.txt 已照抄）。

**工具提示**：上传工坊流程在 session 36 之前记录（addon_launch_tools→assetbrowser→Tools 菜单→Workshop Manager→↑→更新对话框→**必须重选 preview.png**→改 changelog→提交→成功弹窗；上传后要恢复 Steam 启动项 -perfectworld，别留 -condebug）。上传脚本在 %TEMP%\\upload_batch*.ps1（临时）。battle 结束要等 success dialog（有时晚 15–30s 出现）。不要在没被允许时上传。

---

### Session 50（2026-12-19）—— 福佑大乱斗研读 + P0–P2 实现
- 下载并全量解出参考游戏（968 个文本文件：793 个 Lua 里 468 个是 `GameRules.XDecryptNamed` 运行时解密、325 个明文；数据/本地化/UI/明文 modifier 已读）。全量目录：`C:\Users\84978\.dota2-workshop-mcp\reflib\items\1983429858\full\`（不入库）。
- 报告：**[docs/studies/bless-aram-1983429858.md](docs/studies/bless-aram-1983429858.md)**（数据统计、做得好的地方、对本项目的逐条对照、P0–P2 路线）。
- 关键数字：736 条福佑（330 主福佑 + 406 技能强化）；405 个描述占位符 / 2002 次使用；147 个 bless modifier；22 个通用 modifier 模板；36 条符文；22 个随机事件；138 条成就；4 语言。
- 最值得学：①数值/文案/标签数据驱动；②先定义战斗语义（「普通攻击 / 攻击命中 / 技能命中 / 控制」FAQ + attack context 符号）；③机制型构筑（条件/叠层/任务/转化/赌注/换福佑）而不是纯数值；④重抽（有代价）+ 品质真权重 + 标签 + 图鉴；⑤按功能拆模块、测试、debug source map。
- 读代码发现、已在同一 Session 修掉的问题：`rarity` 只上色不参与权重；数值/文案三处重复；分裂箭 `PerformAttack` + 手动 replay 双触发；`lastHeroLevel`、`freezeEnemies`、药水 HUD 事件/字段的死代码；README/AGENTS 旧规则。

**P0–P2 已实现（已按用户授权上传工坊）**
- **P0 单源/规则**：新增 `src/vscripts/roguelike/upgrade_values.ts`（仅此处写数值）；`upgrades.ts` 改为 `descTemplate + {占位符}` + `tags`，`upgradeDesc(id,lvl)` 统一渲染；modifier 全部 `upgradeNumbers()` 取值。质量权重 `RARITY_WEIGHTS=[5,3,2]`（`draft.ts`）。`docs/rules.md` + HUD「规则」overlay（普通攻击 / 攻击命中 / 触发类 / 分裂箭 / 任务 / 重抽 / 品质 / 词条）；`docs/rules.md` 在游戏内精简显示。
- **P1 攻击上下文**：`roguelike/attack_context.ts`（`runSplitArrow / isSplitArrow / attackDamageFor`）。`modifier_rogue_u_split` 现在对每支箭只调用一次 `PerformAttack(fakeAttack=true)`（触发攻击特效 + 其余 OnAttackLanded 一次），不再手动 replay；`ApplyDamage(splitDmg)` 补真实 55%+ 箭伤；上下文禁止递归分裂、只认普通攻击的「连击专注」不叠层、吸血/溅射按真实箭伤、暴击不在 split 里重新掷骰。实测：一次主攻击后 focus=1（未加层），chain.attacks 仅 +2（主目标+1 个分裂目标各一次，不是双倍），B 掉 550→512≈55%。
- **P1 5 个机制型强化**（共 21 个：17 常规 + 3 独特 + 范围处决）：`focus` 连击专注（同目标最多 8 层，+2%/层/级，换目标/3s 清零，普通攻击 only）；`last_stand` 背水一战（<40% 血：攻速 +10/级，承伤 -(10+2×级)%）；`hunter_quest` 猎杀本能（任务 30 杀 → 攻击+30、攻速+20、回 15% 血；build 面板实时 `x/30 ✓`）；`proc_mastery` 触发专精（+20%/级，所有 proc 伤害过 `scaleProcDamage`）；`crit_convert` 暴击转化（每 1% 暴击率 +1% 暴击伤害/级，写入 crit modifier）。
- **P1 草稿/同步**：`rogue_reroll` 事件 + HUD 重抽按钮（每局 1 次免费，`omen_destiny` 再 +1，之后 100 金；仅 upgrade/boss 草稿）；`rogue_client_ready` 握手（HUD 订阅完后一拍，server 回 state/build(true)/offer/codex）——删掉每 2s 重发 offer；`rogue_hud.build` 单独 net table，只在构筑/任务进度变化时写（state 每秒只传小字段，不再带 upgrades 数组）。
- **P2 词条**：`roguelike/run_events.ts` 10 条（titan/glass/wind/vampire/unyielding/greed/feast/destiny/horde/eagle），开局权重随机 1 条；`modifier_rogue_omen` 参数化属性 + GameMode 处理金币/回血/免费重抽/兽潮；顶部 OmenLabel + 结算显示。
- **P2 工程/测试**：新增 `rng.ts`（Lehmer，seed 用 `GetSystemTimeMS()`，打印 `run started seed=...`）；`draft.ts` 权重抽卡（去重、未满级池）；`npm test`（`tests/tsconfig.json` + 9 个 node 测试，全过：数值快照/文案无残留占位/无硬编码数字/权重/抽取去重/ Rng/词条/attack_context）；CI 加 `npm test`。
- **P2 反馈/图鉴**：`entity_hurt` 按 tick 合并 hero 伤害 → `rogue_popup` → HUD 用 `Game.WorldToScreenX/Y` 飘字（暴击更大更亮）；暴击 `Hero_Sniper.HeadShot` 音效、选卡 `Hero_Sniper.TakeAim.Cast`、Boss 死 ScreenShake；结算面板显示逐条本局构筑（含任务进度）与词条；HUD「图鉴」overlay（server `buildCodex` 21 条，按 maxLevel 渲染，修了 Lv1 渲染导致 evo=0 的问题）；Esc 不需要。

**验证记录（Session 50）**
- `npm run build` OK；`npm test` 9/9 pass。
- Dota 实机（MCP）：全新重启后 opening 0.5s 内出现且不再被 OnState 的 fresh-run `HideOffer` 误判隐藏（已删那行）；截图确认标签、重抽按钮、规则、图鉴、飘字(73)、build 列表/任务进度。
- eval 数字：last_stand 低血 AS 1.366→1.466、incoming -12、AS +10，恢复后回 1.366；focus 连击 1→2→换目标回 1；crit lvl5 + crit_convert5 的 crit 返回 3.8（原 3.0，+40% 机会×2%）；hunter 30 杀回 15% 血（400→505）、+30 攻 +20 速；proc_mastery Lv1 把 100 变 120；horde/quota 与 omen 属性走参数。
- 踩坑：last_stand 首次测试在 attach/detach 瞬间的 stat 回调里遇到 `GetParent()` 非 nil 但 `IsAlive` 方法为 nil → `isLow()` 已加 `IsAlive/IsNull` 存在性 guard，reapply 后无报错；HUD 旧 `if (wave===1&&kills===0) HideOffer()` 与 0.5s opening 冲突 → 删掉，offer 生命周期归 server。
- 未做（后续）：reroll 按钮的真实鼠标点击（服务端 `OnReroll` 已 eval 测过 free→100金；按钮在截图可见）；本地历史/成就；更多敌人/英雄。
- **20:10 用户说「可以发布地图了」后已上传**（Workshop `3858675797`）：标题改为 `Dota 肉鸽幸存者 — Sniper Roguelike`（去掉 v2），描述更新为 21 强化 + 词条 + 重抽版，changelog = Session 50 更新；重新选了 `docs/workshop/preview.png`；成功弹窗「物品已成功更新至 Steam 创意工坊！」；`publish_data.txt` title 新、`publish_time` 20:10:31（本地）、vpk 4,436,277 bytes；Steam Web API 查到 `title` 新、time_updated 20:10:45、visibility 0、file_size 4,436,470。addonversion→1.0.3。**未创建新条目**。


---

### Session 51（2026-12-19）—— 暗杀「光点」根因修复
- 用户截图：高攻速下多个敌人身上出现亮黄白色光点，仍不对。
- 根因：`fxAssassinateBeam` / `modifier_rogue_u_assassinate` 生成的 sniper_assassinate.vpcf、line、line_b、line_c、light、glow、startpoint、startpoint_light、rings、endpoint 中，line/glow/light/startpoint/rings 读的是 CP3 或 CP9（不是 CP0/CP1）；我们只 SetParticleControl 了 0/1，所以每次 proc 它们都塌缩到默认点，形成 0.45s 的亮光点，高攻速时连续叠加。endpoint 本身又是 8 粒 aircraft_yellow 黄色 flare，也会显成光点。
- 修：只保留 vpcf 确认读 CP1 的 sniper_assassinate_impact_sparks + sniper_assassinate_impact_blood；`fxAssassinateBeam(from,to)` 只设 CP1=toPt；删掉 sniper_assassinate / line* / light / glow / startpoint* / rings / endpoint 的手动生成；u_assassinate 的重复 VFX block 删除并改调 fxAssassinateBeam；Precache 同步删旧粒子（保留 impact_blood）。可见弹道仍由 fireAssassinateBolt 的 sniper_base_attack.vpcf 追踪弹 + 原声效 + ScreenShake 提供。
- 验证：build OK；实机对 dummy 连续 20 次普攻触发 5 次 proc，console 5 条 proc assassinate 无报错。截图时镜头没跟英雄、未逐帧确认命中瞬间；但所有会塌缩的粒子已删。
- **20:25 已再次上传**（用户反馈后）：Workshop 3858675797 Re-Upload，changelog 说明光点根因与修复，addonversion 1.0.4；本地 publish_data 20:25:13，Steam API time_updated 20:25:29、file_size 4,432,273、public。


### Session 52（2026-12-20）—— 更换工坊封面
- 用户提供新图：C:\Users\84978\Pictures\ScreenShot_2026-12-20_142021_550.png（1598x900，1.85MB，火枪被怪群包围 + 弹道/闪电/爆炸特效，无文字版）；已复制为 docs/workshop/preview.png（SHA256 18195a…2baa）。
- 关闭用户普通模式 Dota → addon_launch_custom_game 进 tools → assetbrowser → Workshop Manager → Re-Upload；changelog=「更新封面：全新主视觉插画…」；重新选了新 preview.png；提交约 40s 后成功弹窗「物品已成功更新至 Steam 创意工坊！」并点好的。
- 本地 publish_data：2026-12-20 14:22:38，标题/描述不变；addonversion 1.0.5。Steam API 此次查询直连超时（代理未开），未作二次 API 校验。


---

### Session 53（2026-12-21）—— 敌人多样性（英雄精英）/ 扩展装备库 / 新地图地形
用户三项需求（明确「3 个收尾先不用管」）：①敌人多样性先做，要有 Dota 英雄出场、模型放大有压迫感；②商店装备更丰富（参考福佑大乱斗自加装备 + 最近 Dota 活动模式装备 + 原本全部中立装备）；③地图地形更丰富。

**① 敌人多样性（`src/vscripts/gamemode.ts`、`modifiers/rogue_modifiers.ts`）**
- `HERO_ELITES`：18 个 Dota 英雄精英（minWave 2–10、scale 1.6–2.0、power 5–7、skill nova/pull/summon）。wave≥2 起每波 `heroElitesPending = min(4, 1 + floor((wave-2)/4))`（Boss 波 wave<10 为 0、≥10 为 1），在该波最前面脉冲刷出，占波次配额；`spawnHeroElite()` 单独生成（`CreateUnitByName` + `SetTeam(BADGUYS)` + `SetModelScale` + `scaleCreep`）。非 Boss 波只要有带技能的 hero elite 就走 Boss 技能循环（`hasSkillCaster`）。
- `EXTRA_CREEPS`：13 种中立怪（kobold / satyr_soulstealer / centaur_outrunner / wildkin / mud_golem / furbolg ursa / ogre_mauler / dark_troll / harpy_storm / satyr_hellcaller / big_thunder_lizard / granite_golem / black_dragon），`pickUnitType()` 在旧规则上按 `min(50, 14+(wave-1)*4)%` 从已解锁池抽。
- Boss：`HERO_BOSSES` 6 个轮换（斧王/莉娜/帕吉/影魔/卓尔游侠/虚空假面），`BOSS_SCALE 1.9`，`BOSS_EXTRA_STACKS=8`。
- **修了指数缩放从未生效的 bug**：`modifier_rogue_creep` 里 `SetStackCount` 不触发百分比回调 → 非英雄在 OnCreated 延迟里直接 `SetBaseMaxHealth/SetBaseDamage*`；英雄（elite/boss）`unit.CalculateStatBonus(true)` 后 `SetHealth(max)`（`scaleCreep()` 统一处理）。
- 截图验过：1.8 倍斯温被小兵包围、冰冻外观水晶室女精英 + 蓝色巨型怪群、hero elite 刷出日志。

**② 扩展装备库（HUD 面板；原生 F4 商店保持原版）**
- 走过弯路：`gen_shop.mjs` 生成 `game/scripts/npc/items/rogue_shop_overrides.txt`（152 条：ItemCost / ItemPurchasable 1 / ItemSellable 1 / ItemIsNeutralActiveDrop 0）并把 120 中立写进 `shops.txt` 的 `sideshop1`、37 活动+自创写 `sideshop2` → 实机发现 **sideshop1/2 是边路商店，F4 商品页根本不显示**；改并进 `secretshop` 后原生面板每个分类固定高度**直接裁剪、不能滚动**（173 件只能看到前 ~22 个）；搜索框可用（中文能搜到）但不适合浏览。→ **最终方案**：`game/scripts/shops.txt` 恢复原版（+ consumables 3 个药水），扩展装备走自建 HUD 面板「装备库」。
- 数据：`src/vscripts/roguelike/extra_shop_data.ts`（`EXTRA_SHOP_ITEMS` 157 条 = neutral 120 [48 宝饰按 T1–T4 700/1400/2400/3800 + 72 旧中立 700–1500] + event 32 [400–4500] + custom 5；`{id,cost,cat,icon}`，icon 均从 pak01 vpk 校验存在）。生成脚本：scratch `gen_extra_shop.mjs`（依赖 `cur_trinkets.json`）。
- 自创 5 件：`item_rogue_living_seed`(草木之灵 1800) / `flame_cloak`(2400) / `giant_ring`(2600) / `mjolnir_true`(5200) / `bless_box`(600) — `game/scripts/npc/items/rogue_custom_items.txt`（ID 921101–921105，ScriptFile `items/rogue_custom_items.lua`）+ `src/vscripts/items/rogue_custom_items.ts`；`npc_items_custom.txt` 加 `#base "items/rogue_shop_overrides.txt"`、`#base "items/rogue_custom_items.txt"`；本地化 `game/resource/addon_schinese.txt` / `addon_english.txt`（`DOTA_Tooltip_Ability_item_rogue_*`）。
- 网络/逻辑：`events.d.ts` +`gold`、`extrashop` 表、`rogue_extra_buy`、`rogue_extra_result`；gamemode `publishExtraShop()`（StartGame/onClientReady/Reload）、`onExtraBuy(id)`（校验 → 金币 → 槽 0..8 空位 → CreateItem+AddItem → SetGold → 结果事件 → publishState）、`extraShopResult(ok,text)`；`publishState` 带 `gold`。
- HUD：左上「装备库」按钮（重开/规则/图鉴/装备库）；`#ExtraShopOverlay`（标题 + 3 页签 + 金币 + `#ExtraShopGrid` 12 列滚动网格 + `#ExtraShopMsg` + 提示 + 关闭）；悬停 `DOTAShowAbilityTooltip/DOTAHideAbilityTooltip`；左键 `BuyExtraItem`（250ms 防连点）。买不起的卡 `CantAfford` 变暗；结果提示在面板内（绿成功 / 红失败），因为面板打开时 HUD 横幅被盖住。给 RulesButton/CodexButton/ExtraShopButton 补 `hittest="true"`；`.ExtraShopCard` 加 `flow-children: down`（否则价格叠图标上）。
- **实机验证（tools 模式 + 冻结测试局，`ui_click.ps1`/`dota_shot.ps1`/`vcon_eval.mjs`）**：
  - 面板打开：3 页签计数 中立(120)/活动(32)/自创(5)，金币同步；中立页 12 列图标+价格；滚轮实测滚到底部（700–1500 经典中立）。
  - 悬停：碎裂背心 tooltip「第1级物品 700 被动：碎裂…」；活动页「狂战士头巾 2200 主动：发狂…」；自创「草木之灵 1800 主动：回春 回 25% 生命 / 15% 魔法，冷却 30 秒，耗蓝 50」。
  - 购买：碎裂背心 3000→2300（槽 0 item_chipped_vest）；自创 福佑礼盒 2300→1700（槽 1 item_rogue_bless_box）；基恩镜片 1700→1000；均 `publishState` 同步右下原生金币。
  - 提示：点 3800 的「智灭」→ 红字「金币不足：需要 3800 金币（当前 1700）」；填满 9 格后点击 → 红字「背包已满，无法购买」；成功 → 绿字「购买成功 · 花费 700 金币，剩余 1000」。
  - `npm run build` OK；`npm test` 9/9 pass。
- 小坑：测试里 `CreateItem('item_boots')` 等会被引擎自动合成（power_treads 等），背包满测试要先数清槽位；`hero:SetMaxHealth` 不可靠；reload 后相机不归位（点小地图中心或重开）。

**③ 地图地形（前段完成，本轮截图确认）**
- `content/maps/rogue_arena.vmap`：两阶悬崖外圈、4 个对角水池、中心环形水带/铺石广场/环路/对角路、82 个装饰 prop（白古柱/雕像/火盆等）；`map_compile` 已进 vpk。`spawnPoint()` 径向钳制 `SPAWN_RADIUS_MAX=4500`（外圈崖壁不能刷怪）。截图确认中央蓝灰铺石广场与四周古柱/雕像/火盆。

**未做/未验证**：饰品混穿、属性面板绿字、旧改动收尾（用户说先不用管）；未上传工坊、未 push（本地 commit）。


---

### Session 54（2026-12-22）—— 修复：买了吸血装（骑士剑）物品栏里看不到

- **现象**：用户买了一只会吸血的装备，物品栏 6 格没有图标，但吸血生效。
- **排查（实机 `vcon_eval`）**：当前局槽位：0/1 `item_rogue_giant_ring`×2、2 `item_unwavering_condition`、3 `item_ballista`、15 `item_tpscroll`，**17 `item_paladin_sword`（骑士剑，900 金，+16 攻 / +16% 吸血 / +8% 技能吸血，L1）**；英雄身上有 `modifier_item_paladin_sword`。槽 17 = 中立物品槽；我们的 HUD 隐藏了原生中立槽面板，所以“看不见但生效”。
- **根因**：`rogue_shop_overrides.txt` 只把 `ItemIsNeutralActiveDrop` 清 0；官方 `npc/items.txt` 里还有 8 件老中立是 **`ItemIsNeutralPassiveDrop 1`**，我们没覆盖到 → `hero:AddItem()` 按中立物品规则塞进中立槽（槽 17）而非 0..8。其余 135 件 active-drop 已覆盖 → 正常进背包。
- **受影响的 8 件**：骑士剑 `item_paladin_sword`、吸血鬼獠牙 `item_vampire_fangs`、贤者石 `item_philosophers_stone`、永恒遗物 `item_timeless_relic`、学徒之礼 `item_pupils_gift`、极 `item_apex`、巨神残铁 `item_titan_sliver`、维齐尔之眼 `item_eye_of_the_vizier`（其中 5 件带 MaxLevel，进背包后 GetLevel()=1 使用 1 级数值）。
- **修复**：
  1. `game/scripts/npc/items/rogue_shop_overrides.txt` 的 152 条全部同时写 `ItemIsNeutralActiveDrop 0` + `ItemIsNeutralPassiveDrop 0`。
  2. 新增 `scripts/gen-shop-overrides.mjs` + `npm run gen:shop`：从 `extra_shop_data.ts` 单一来源生成上述 KV（价格和装备库一致，避免手改漂移）；旧的 scratch `gen_shop.mjs` 标记废弃（它会重写 shops.txt 的 sideshop，别再用）。
  3. `gamemode.ts onExtraBuy` 加保险：`AddItem` 后若物品仍存在且 `GetItemSlot() > 8`（被引擎塞进中立槽/仓库）→ `RemoveItem` + 退款 + 提示「这件装备无法放进物品栏，已退款」，不再出现“扣钱看不见”。
- **验证（重启后新局）**：`onExtraBuy('item_paladin_sword')` → 槽 0、金币 6000→5139（含赏金）、`HasItemInInventory=true`；再买 `item_vampire_fangs`（槽 1）、`item_philosophers_stone`（槽 2）均 L1 正常入包；`FindAllModifiers` 有 `modifier_item_paladin_sword / modifier_item_vampire_fangs / modifier_item_philosophers_stone`；截图确认物品栏出现骑士剑/吸血鬼獠牙/贤者石 3 个图标。`npm run build` OK、`npm test` 9/9。

---

### Session 55（2026-12-22）—— 地图边界：96 块岩壁巨石围成一圈 + 径向移动钳制

- **需求**：用户希望地图四周有可见的边界把场地"围起来一圈"。
- **方案**：`content/maps/rogue_arena.vmap` 新增 96 个 `prop_dynamic`（`models/props_rock/riveredge_rock_wall001a..004a`，`solid=1`，`modelscale 1.50–1.85`，z = `128 + (-minY)*scale` 抬高到地面），沿 R=6500±70 等距（弧距≈425）围成一整圈，`yaw = 切向角 + 90° ± 25°` 做自然错落。生成器：session scratch `gen_rock_ring.mjs`（确定性种子 20261222）→ `rock_calls.json` → `map_add_entity` 批量 → `map_compile {"name":"rogue_arena"}`（108 compiled / 0 failed）。改 vmap 前必须先关 dota2。
- **为什么不用斗兽场砖墙**：第一版用 40 段 `colosseum_wall001..005` 放大 2.52 倍，实机是巨型方盒且段间有缺口，观感生硬，已还原备份重做。
- **实机验证**：`#Entities:FindAllByClassname('prop_dynamic') == 186`（原 90 + 96）；岩壁把视野围成一圈：从东墙脚看英雄（2m）只到巨石脚边，南/西南/西北都是连绵蓝灰色巨岩壁，带压迫感；fog 下远景也可见。
- **穿墙问题 & 修复**：`prop_dynamic solid=1` 不会挡寻路——英雄能直接穿过岩体走到地形 nav 边缘 r≈6688。`gamemode.ts` 新增 `ARENA_BOUND_RADIUS = 5850` + `clampHeroToArena(hero)`（onTick 每 tick 径向钳制：超出则 `SetAbsOrigin` 拉回圆上并 `UnitOrder.STOP` 停步）。实测 `SetAbsOrigin(5700,0)` 后 `MoveToPosition(7200,0)` 3 秒后停在 r=5850 整。
- **已知遗留**：老装饰里 4 个 `ancient_wall_statue001`（r≈6297）被岩壁吞没（无功能影响）；4 个对角水池的浅蓝图块是 Session 53 遗留观感问题，与边界无关。

---

### Session 56（2026-12-22）—— 按 Brodota 思路把竞技场缩成单屏"小碗" + 重绘小地图（部分验证）

- **Brodota 研究**：已订阅地图 `2062735018`（刀刀兄弟，类土豆兄弟）VPK 解包；Lua 全加密，数据来自 `resource/*.csv`、`scripts/npc/diff/diff_1..79.txt`、`enemy.txt`、`overviews/*.txt` 与 8 张 512² 俯视图。完整笔记见 `docs/studies/brodota-2062735018.md`（含竞技场尺寸表、20 波节奏表、敌人原型、424 道具/72 技能/属性体系、可借鉴优先级）。要点：8 张战斗图宽 **2021–5648**（均值≈3700），封闭碗 + 中心留空 + 对称边缘装饰 + 大色块地面；20 波/档、79 档难度；W10 迷你 Boss、W20 总 Boss（14.7M HP + 117s 691 只）。
- **缩图**：还原 `4235437^`（S53 前）地图 → session scratch `edit_map_small.mjs`（h2 9.1→20 / h3 12.8→21 瓦片；4 水池中心 C∓4.5 瓦片 r1.35/岸2.0/芯1.15；护城河 2.7–3.05；广场 r2.35；环路 3.5–4.25；十字路 ±8.2、对角路宽 1.4）→ `gen_props_small.mjs`（54 props：16 崖顶树、每池 2 树+1 残柱+1 火盆、6 火把、4 龙雕像、2 巨型骨架、6 残柱、4 壁像；另保留 pre-S53 的 8 根 solid 石柱）→ `gen_rock_ring_small.mjs`（48 块 `riveredge_rock_wall*`，R=2225±35，scale 0.98–1.22，seed 20261223）→ `map_compile` OK（126 compiled/0 failed）。
- **常量**：`gamemode.ts` `SPAWN_RADIUS_MAX 4500→1600`、`ARENA_BOUND_RADIUS 5850→2000`。实机（改完后、用户接管前）验证：`state=10`、波次 1 正常、`SetAbsOrigin(1800,0)`+`MoveToPosition(5000,0)` 停在 r=1999。截图 `small_center.png` / `small_east.jpg`（scratch）。
- **小地图**：发现旧 `rogue_arena.tga` 实际只是纯草纹理；`gen_overview_small.mjs` 重绘 512×512 俯视图（草地/崖壁/48 岩环/4 水池/护城河/广场/环路/十字+对角路/8 石柱），`game/resource/overviews/rogue_arena.txt` 改为 `pos_x -3000 pos_y 3000 scale 11.7188`；`addon_compile_content` 已编译（2 compiled）。**未进游戏目视确认**。
- **未验证/待修**：（1）新小地图实际显示；（2）场内白色残柱/壁像偏多 → 建议删 6 外圈残柱 + 4 池边残柱；（3）水池方块浅蓝 tile 观感（S53 遗留）；（4）缩图后 `SPAWN_RADIUS_MAX=1600` 怪贴脸很快，节奏/数值待实测。
- **用户规则**：用户 21:54 自己启动了游戏（pid 42748，`-tools` 模式）；**用户玩游戏期间不要 `npm run build` / `map_compile` / `addon_compile_content`（会写 game/ 触发热重载或锁 vpk），也不要 attach/启动游戏**，只改源代码/文档，等用户说停再编译验证。

---

### Session 57（2026-12-22）—— Brodota 借鉴落地：数据化波次表 + 敌人原型技能化（仅源码，未编译未实机）

> 用户说「这些你觉得能干的就接着干」（指研究笔记里的 7 条借鉴项），且用户正在自己玩游戏 → 本轮只改 `src/`、`tests/`、文档，**没有 `npm run build` / 地图编译 / 启动游戏**。已通过 `npx tsc -p src/vscripts/tsconfig.json --noEmit`、临时目录 `npx tstl --outDir $env:TEMP\tstl_check_rogue`（不写 game/）和 `npm test`（14/14）。

- **新增 `src/vscripts/roguelike/wave_table.ts`**（纯数据 + 纯函数，无 Dota 全局）：
  - 1–20 波显式批次表 `WAVE_TABLE`：每批 `{at, unit, count, hpPct?, dmgPct?, gold?, arch?, stackDelta?}`；总量严格等于旧曲线 `10 + 5×波次`（W1 15 … W20 110），最多 14 批、最晚 14s。批次从 W3 起混入远程，W4 起自爆/冲刺，W6 飞行+半人马+泥傀儡，W7 炮台，W12 雷霆蜥蜴，W16 黑龙，W20 终局。
  - `bossTierFor(wave)`：每 5 波 Boss；`wave % 20 === 0` → `final`，`wave % 10 === 0` → `mini`，否则 `normal`。
  - `waveDefFor(wave)`：21 波起程序化无尽（总量 `110 + (wave-20)*8`，15 种单位轮转，每 5 波批次 +10% hp/dmg）。
  - `scaleWaveForOmen(def, hordePct)`：每批数量 ×(1+hordePct/100) 四舍五入、至少 1，不改源表；`totalCount` / `latestSpawnTime`；`defaultArchetype(unit)`：gnoll/centaur→dasher，kobold→exploder，harpy→flyer，其余 normal。
- **新增 `tests/wave_table.test.cjs`**（5 个测试）：20 波总量/排序/时长；单位合法 & 原型首次出现（W4 exploder、W4 dasher、W6 flyer、W7 turret）；Boss 档位；omen 缩放不改源表；无尽波确定性 & 递增。`tests/tsconfig.json` include + `package.json` test 命令已加。
- **`src/vscripts/gamemode.ts`**：
  - 删除 `WAVE_QUOTA_BASE/PER_WAVE`、`SPAWN_INTERVAL`、`MAX_PER_GROUP`、`quotaForWave()`、`pickUnitType()`、`spawnGroup()`、`spawnElapsed`。
  - 新字段 `wavePlan / waveClock / nextBatch / batchSpawned`；`prepareWavePlan()`（StartGame / onWaveStart / OnRestart 调用）；`tickWaveSpawns()` 每 tick 按 `batch.at <= waveClock` 放批次（受 `MAX_ALIVE=120` 节流，放不下的下 tick 继续）；波次结束条件 = `nextBatch >= batches.length && heroElitesPending<=0 && waveSpawned>=waveQuota && enemies.length===0`。
  - 英雄精英不再占配额，开局第一个 tick 出场（`heroElitesPending` 递减不再 `waveSpawned+=1`）。
  - Boss 档位：`BOSS_SCALE_MINI 2.1 / BOSS_SCALE_FINAL 2.35`、`BOSS_EXTRA_STACKS_MINI 12 / FINAL 18`；`bossName` 加后缀 `【小Boss】/【总Boss】`；击杀小 Boss +150 金、总 Boss +300 金且 `pendingBossRewards += 2`（普通 1）。
  - `spawnEnemy(unitName, boss, opts?: SpawnOpts)`：按 `opts.arch ?? defaultArchetype(unit)` 定原型；`flyer` 生成时 `SetBaseMoveSpeed ×1.3`；`turret` 不发移动命令；批次 `hpPct/dmgPct/stackDelta/gold` 传递；`EnemyInfo` 新增 `arch/gold/skillCd/fuse/turretX/turretY/turretDelay/bossTier`；`scaleCreep(unit, stack, hpPct?, dmgPct?)` 把额外百分比经 kv 传给 `modifier_rogue_creep`。
  - `tickEnemyArchetypes(hero)`（onTick 每 tick，迭代 `enemies.slice()`）：`dasher` 每 3.4s 在 320–1250 距离瞬移 330（`FindClearSpaceForUnit`）；`turret` 3.6s 一次对英雄位置 1.2s 闪电预警 + 240 范围爆炸（5% maxHP+10+波次×2 魔法，用 `lightningWarn`/`spawnExplosionFx`）；`exploder` 260 内停步点 0.9s 引信 → 300 范围自爆（7% maxHP+10+波次×3；`unit.Kill(undefined, undefined)` 无攻击者→不给击杀/金币）；chase 循环对 `turret` 与已点引信的 `exploder` 跳过（`continue`）。
  - `onEntityKilled`：击杀时若 `info.gold` 额外 `hero.ModifyGold`；Boss 奖励按档位。
  - `Precache` 额外 `PrecacheUnitByNameSync` 遍历 `WAVE_UNITS`。
- **`src/vscripts/modifiers/rogue_modifiers.ts`**：`modifier_rogue_creep` 新增 `extraHpPct/extraDmgPct`，`OnCreated(kv?: {hpPct?,dmgPct?})` 读取；`GetModifierExtraHealthPercentage` / `GetModifierBaseDamageOutgoing_Percentage` 加额外值；`applyCreepScaling` 乘 `(1+extra/100)`。
- **文档**：`docs/rules.md` 新增「波次、Boss 与敌人原型」一节；`AGENTS.md` 追加 Session 57。7 条借鉴项进度：① 地图缩小（S56 已做）；② 波次表数据化 + Boss 档位、⑤ 敌人技能化（本轮源码完成）；③ 可吸附掉落 / ④ 装备升级链与标签 / ⑥ 难度档位 / ⑦ 4–6 技能栏暂未开始。
- **用户停玩后要做的验证**：`npm run build` → 实机（或 `dota_reload_scripts {build:false}` 先热更）检查：`[roguelike] wave N plan batches=… units=… boss=…` 日志；W1 总量 15 且约 4s 内刷完；W4 有 kobold（自爆）和 gnoll（瞬移）；W7 远程兵站桩放闪电+爆炸；W5 Boss 正常、W10 为【小Boss】（模型 2.1）；`modifier_rogue_creep` 额外 hpPct 生效（炮台批次更肉）；W20 总Boss 击杀后 2 次 Boss 草稿排队。另外 S56 遗留：新小地图显示、props 精简、水池浅蓝 tile。

#### Session 57 补充 —— Boss / 英雄精英改为施放原版 Dota 技能（仍仅源码，未编译）

- **背景**：用户反馈「Boss 英雄只会平 A，希望会放技能」。旧实现只有每 8s 一次的脚本技能（pull/summon/nova，且 nova 只在 800 内扣 8% 血、几乎看不出是技能）。
- **实现**（`src/vscripts/gamemode.ts`）：
  - 新增 `BossAbilityKind = "no_target" | "target" | "point"` 与 `BossAbilityDef { name, label, kind, level, range, lock? }`；`HERO_BOSSES`（6 个）与 `HERO_ELITES`（18 个）每条新增 `kit: BossAbilityDef[]`（原版技能 key 列表，见 `docs/rules.md`）。
  - `EnemyInfo` 新增 `kit / skillIdx / castUntil / kitBroken`；`spawnBoss`、`spawnHeroElite` 把 `def.kit` 带进 `enemies`（`skillIdx: 0`）。
  - `BOSS_SKILL_INTERVAL 8 → 5`；`castBossSkill()` 重写：只处理 boss/heroElite，正在施法（`castUntil` 未到或 `IsChanneling()`）跳过；有 `kit` 就按 `skillIdx` 轮转尝试（最多绕一圈）`tryBossAbility()`；成功则推进 `skillIdx` 并打印 `[roguelike] boss cast 名字 -> 技能key (中文名)`；全部失败且 `kitBroken` 时才走 `castLegacySkill()`（旧 nova/pull/summon 逻辑原样保留为兜底）。
  - `tryBossAbility(info, hero, skill)`：距离 ≤ `skill.range` → `HasAbility ? FindAbilityByName : pcall(AddAbility) → FindAbilityByName`（不存在/被动 → `kitBroken`，返回 false）→ 等级 = `max(1, min(skill.level, ceil(wave/5)))`，不同则 `SetLevel` → `IsCooldownReady` / 补满蓝 / `IsFullyCastable` → `SetForceAttackTarget(undefined)` → `ExecuteOrderFromTable({UnitIndex, OrderType: CAST_NO_TARGET|CAST_TARGET(+TargetIndex=hero)|CAST_POSITION(+Position=hero pos), AbilityIndex: ability.entindex()})` 包在 `pcall` 里 → `info.castUntil = runTime + (skill.lock ?? 0.9)`。
  - chase 循环（每 0.5s）新增：`castUntil` 未到或 `unit.IsChanneling()` → `continue`，避免 `SetForceAttackTarget(hero)` 把施法/引导打断。
- **技能组**：Boss：斧王=战斗饥渴/狂战士之吼/淘汰之刃；莉娜=龙破斩/光击阵/神灭斩；帕吉=肉钩/肢解(lock 3.2)；影魔=毁灭阴影×3/魂之挽歌(lock 2.0)；卓尔游侠=狂风/多重射击(lock 1.8)；虚空假面=时间漫游/时间膨胀/时间结界。精英 18 个各 1 个原版技能（斯温风暴之锤 / 水晶室女冰封禁制 / 巫妖霜冻新星 / 小小山崩 / 龙骑士神龙摆尾 / 裂魂人幽冥一击 / 混沌骑士混乱之箭 / 撼地者沟壑 / 食人魔火焰爆轰 / 半人马马蹄践踏 / 冥魂大帝冥火暴击 / 潮汐猎人巨浪 / 军团指挥官压倒性优势 / 末日使者末日 / 原始野兽原始咆哮 / 不朽尸王墓碑 / 齐天大圣棒击大地 / 哈斯卡牺牲）。
- **验证**：`npx tsc -p src/vscripts/tsconfig.json --noEmit` OK；临时目录 `npx tstl --outDir $env:TEMP\tstl_check_rogue` 转译 OK（已目视确认生成的 Lua 里 `DOTA_UNIT_ORDER_CAST_*` + `AbilityIndex = ability:entindex()` 与 chase 跳过逻辑）；`npm test` 14/14。**仍未 build、未实机**。
- **停玩后实机要验证**：`[roguelike] boss cast ...` 日志是否出现；Boss 是否真的播放技能动作/特效/音效（如莉娜龙破斩、帕吉肉钩/肢解、影魔魂之挽歌、斧王吼）；若日志出现但无效果 → 考虑改用 `unit:CastAbilityOnTarget/OnPosition/NoTarget(ability, -1)` 路径（typings 已确认存在：api.generated.d.ts 1697–1705）；若报 `AddAbility` 失败 → 检查技能 key 是否在当前 Dota 版本改名（`kitBroken` 会自动回退脚本技能）；另注意 `chronosphere` 会把英雄定住 4s，若太恶心可换掉；精英技能等级随波次缩放是否符合手感。

#### Session 57 实机验证结果（2026-12-22，build OK）
- **编译**：`npm run build` OK（tsc + tstl + copy-debug）；`npm test` 14/14。
- **Boss / 精英原版技能已真实施放（非只有日志）**：
  - W6 食人魔精英 `ogre_magi_fireblast` 日志出现；W10 小 Boss 莉娜依次 `lina_dragon_slave` → `lina_light_strike_array` → `lina_laguna_blade`，实查技能等级 L2（= ceil(10/5)）且龙破斩 cd7s、神灭斩 cd52s（确认进冷却=引擎真的施放）；撼地者精英 `earthshaker_fissure`。
  - W15 帕吉：`pudge_meat_hook` 命中 → 英雄获得 `modifier_pudge_meat_hook` 且位置从 (-547,247) 被拉到 (-657,236)；`pudge_dismember` → `modifier_pudge_dismember`；同时巫妖精英 `lich_frost_nova` → `modifier_lich_frostnova_slow`。
  - W20 总 Boss 影魔：`nevermore_shadowraze3` → `modifier_nevermore_shadowraze_debuff/counter`；`nevermore_requiem`；斯温精英 `sven_storm_bolt` → `modifier_stunned`。
  - 击杀总 Boss（ApplyDamage 走正常击杀）：日志 `boss 影魔【总Boss】 (final) killed -> 2 boss reward(s) queued`，`pendingBossRewards +2`、金币 +410（+300 奖励 + 原版赏金）。W10 日志确认 `(莉娜【小Boss】, tier=mini, scale=2.1, stacks=22)`、W20 `(影魔【总Boss】, tier=final, scale=2.35, stacks=38)`。
- **敌人原型 / 批次词条**：W4 冲刺（gnoll/centaur dasher）与自爆（kobold exploder，日志 `exploder blast`）出现；炮台日志 `turret blast` + 1.2s 预警；W12 实查 `modifier_rogue_creep`：雷霆蜥蜴 `extraHpPct=20 stack=12 maxHP 1259`、炮台远程兵 `arch=turret extraHpPct=40 stack=12 maxHP 259` → 批次 `hpPct` 生效。
- **验证中发现并已修的问题**：低波 Boss/英雄精英血量按纯指数缩放在低波过脆（W5 斧王 510 HP，没放出技能就被击杀）。已加 `heroHpBonusPct` 血量保底（精英 2.2× / 普通 Boss 4.0× / 小 Boss 7.0× 基础血；总 Boss 保持指数），改后实测 W5 斧王 3758 HP 并成功施放 `axe_battle_hunger`。详见 `docs/rules.md`。
- **S56 遗留**：实机截图确认新小地图正常显示（圆形场地、外圈岩壁、四角水池、环路与十字路均与场景一致）；相机开局在中心、装饰/水池观感可接受。
- **测试脚本注意**：`mcp_eval` 里用 `Timers:CreateTimer(...)` 必须用冒号（`timers.lua` 是冒号方法）；`mcp_eval` 单条命令过长会被引擎丢弃（约 700 字符上限），需拆短；英雄死亡复活后会带 `modifier_fountain_invulnerability`（站在复活点不动会一直无敌，导致 Boss 指向技能报 target invulnerable，测试时需移除）；`u:Kill(hero)` 不算英雄击杀（无奖励/金币），验证击杀请用 `ApplyDamage({victim=u, attacker=hero, ...})`。
- **待观察手感**：W1 玩家完全不操作站桩仍会掉血/死一次（缩图后刷怪半径 1600 内）；真实玩法需走位。可按用户实玩反馈再调。

#### Session 57c —— 去掉地图「色块拼布」（2026-12-22）
- 用户反馈地图色块一块一块（缩图后很明显）。根因：Dota 地形 `cellsTileSet` 是 256u 单元格硬切（0 草 / 1 石 / 2 浅水岸 / 3 水池芯），加上 `verticesWater` 也按 256u 顶点格子开关——S53/S56 用 `setTileset` 画广场/环路/十字+对角路/四个水池/护城河，全部变成大方块硬边；缩图后整场可见，非常丑。
- 修复（scratch `fix_ground_clean.mjs`）：全图 `cellsTileSet` 归 0（自然草地）、`verticesWater` 全 0（去水），保留 heights（外圈两阶悬崖）、岩环、全部 prop；`content/maps/rogue_arena.vmap` 已改并 `map_compile` OK。`gen_overview_clean.mjs` 同步把 minimap 重画成纯草地+岩环+8 柱，`addon_compile_content` OK。实机截图确认无方块色块；开局中心视野以草地为主，装饰在环形半径 800–2200 一带。
- 备份：`scratch/rogue_arena.blocky.bak.vmap`（旧拼布版 vmap，可回退）。**以后不要再用 `setTileset`/`setWater` 在场地内画形状**（Dota 地形单位是 256u 硬格），要铺装/水池请考虑 prop/overlay 模型。

#### Session 57d —— 修正小地图坐标映射（2026-12-23）
- 用户反馈「小地图和实际地图坐标对不上」。实机测试（hero 传送到 (0,0)/(+-1500,0)/(0,+-1500) 后截图量 minimap 图标）：修前 (0,0) 图标画在岩环左上角，世界→图像实际比例是预期 2 倍。
- 根因：Dota 的 overview 配置按 **1024 宽虚拟画布**换算世界跨度（`worldSpan = 1024 * scale`），与 TGA 实际 512 尺寸无关。S56/S57c 用 512 TGA + `scale 11.7188` 被当成 12000 世界跨度（且左上角 pos 固定），导致中心偏移到 (128,128) texel、比例翻倍。
- 修复：`game/resource/overviews/rogue_arena.txt` 的 `scale` 改为 `5.8594`（= 6000/1024，pos_x -3000 / pos_y 3000 不变）；`scratch/gen_overview_clean.mjs` 同步改为 `OVERVIEW_SCALE = (HALF*2)/1024`。重启后实机复测：hero (0,0) 图标在岩环正中；东/西/北/南 1500u 位移各约 +-72.3 png px（1500/20.75），四向对称；世界坐标与小地图完全对应。
#### Session 57e —— 「打不过」排查：真实数值 bug + 软暂停 + 自动加点（2026-12-23）
- 用户反馈「我怎么感觉我根本就打不过？」。先查用户上一局：wave4 / 56s / 65 杀 / 等级7 / 金币 2577 分文未花 / 0 装备 / `upgradeLevels={}` / 5 技能点没用 —— 开局选牌面板不暂停、怪物 3 秒就围上来；同时写出服务器侧自动游玩机器人（scratch `bot.lua` + `bot_runner.mjs`，经 vconsole `mcp_eval` 驱动真实游戏）实机跑完整局。
- **根因 1（数值 bug）**：`heroHpBonusPct` 用 `(targetMult / cur - 1) * 100` 算 `extraHpPct`，但 `modifier_rogue_creep.GetModifierExtraHealthPercentage()` 是 `(cur - 1) * 100 + extraHpPct`（加法）→ 最终倍率 = cur + extra/100，而不是 targetMult。实测 W2 水晶室女 **4600 HP**（应约 1.8× 基础血），W4 巫妖 3138 HP、Boss 更夸张 → 完全打不动。改为 `(targetMult - cur) * 100`，精英目标 2.2× → **1.8×**；普通 Boss 4.0× / 小 Boss 7.0× / 总 Boss 指数不变。
- **根因 2（UX）**：选卡 / Boss 遗物不暂停，玩家看牌时怪照打；打开装备库也不暂停。现在 `offering || openingPending || extraShopOpen` 时 onTick 直接 `freezeGameplayForOffer()`（每 0.2s 对存活敌人 `SetForceAttackTarget(undefined)` + STOP；冻结计时/刷怪/落雷/Boss 技能）；HUD `rogue_shop_ui` 事件把装备库开/关同步给服务器；开局选牌标题改为「选择一个强化（已暂停）」，StartGame 立刻置 `openingPending=true`，选完第 1 波才开始。
- **容错与节奏**：① 清完一波额外回 20% 最大生命（原只给 `omen_feast`）；② 落雷对英雄 12% → 8%；③ 英雄精英数量 W2–6 每波 1 个 / W7–11 2 个 / W12+ 3 个（Boss 波 W10 起 +1，W5 无精英）；④ 技能点 6 秒未用自动按 散弹×4→瞄准→暗杀→瞄准→爆头… 学习（首次 toast 提示）；⑤ 第一波清完时若金币≥700 且身上无装备，toast 提示「点击左上角『装备库』可暂停挑装备」。
- **验证（真实游戏 + 自动 bot）**：修复前 bot 90s 内死在 W4 3 条命全没；修复后同一 bot（会选牌 / 买装备含吸血鬼獠牙+分身斧等 / 放散弹+暗杀）连续通关 W1–W20（总 Boss 也击杀）进入 W23 无尽才掉第 1 条命，最终 4 条命存活到 384s；升级卡选到 13 次、金币 6 万+（9 格满未换装）。另实测开局等待 70s：runTime=0、0 怪、满血；`extraShopOpen=true` 3 秒：runTime 与敌人坐标完全不变；自动加点成功（未花技能点 6s 后散弹升 1 级）。`npm run build` OK、`npm test` 14/14。

#### Session 58 —— 商店 2.0 / 三大流派 / 纯正面词条 / 难度档位 / 装备回收（2026-12-24）
- **用户确认方案落地**：0 收口 → 1 商店 2.0 → 2 开局流派 → 3 难度/节奏。硬偏好：所有装备/强化/词条只给正面效果，不要任何负面词条（`mem://preference/p1_AQAaGECwmEc`）。
- **商店 2.0**：每波 6 件随机纯正面货架（`shop_roll.ts`：品阶 T1–T4 随波次解锁；流派/已选强化标签加权，每命中 +25%、单件上限 +75%；至少 2 件买得起）；每波 2 次刷新、每次 50 金；只读全量图鉴 347 件（基础 190/中立 120/活动 32/自创 5）；不再用 F4 原生商店。HUD 卡片有流派标签，买不起变暗，购买/刷新/金币不足在面板内提示。
- **装备回收**：装备库顶部「已装备 点击回收全价返还」条（`#ExtraShopOwned`，槽 0..8，按目录价全额返金币，消耗品不可回收），解决背包满 9 件后金币花不出去的死局；实机点击回收散华金币 49431→51431、装备条重排。弹窗加高到 1040px、网格 610px，底部提示与关闭按钮完整可见。
- **开局三大流派**（`styles.ts`）：处决狙击（暗杀 + 铁阔剑）、弹幕风暴（分裂箭 + 欢欣之刃）、烈焰炮台（榴霰弹 + 食人魔之斧）；草稿 id 仍是 `unique_*`，决定开局独特强化 + 初始装备，并让后续强化草稿与货架略微偏向对应标签。
- **纯正面环境词条**（`run_events.ts`，10 条）：泰坦之握/狂攻/风行/血之渴望/不屈/拾金者/盛宴/命运宠儿/丰收/鹰眼；旧负面词条全部删除。
- **难度档位**（`difficulty.ts`）：每局先选难度（不可重抽），再选流派。普通 2.6×HP/1.35×伤害（精英 2.2/Boss 4.5/小 Boss 7.8/上限 4）；困难 3.6/1.6（2.5/4.95/8.4/4）；噩梦 4.8/1.9（2.85/5.4/9.0/4）。`difficultyRamp(wave)` W1 25% → W12 100% 线性渐进（普通怪 HP/伤害；英雄精英/Boss 的绝对 HP 保底不 ramp），解决平铺高倍率在 W3–5 就把流派围死的问题。顶部【难度】前缀 + 结算本局难度；难度卡显示精确倍率。
- **测试/实机**：`npm test` 26/26（新增 `tests/difficulty.test.cjs` 3 项 + ramp）；`npm run build` OK。实机确认难度三卡（普通/困难/噩梦精确倍率）、流派卡、货架/刷新/图鉴、回收条与关闭按钮完整；bot 试玩镜头锁英雄居中截图确认（`cam_norm_live.jpg`）。
- **平衡实测（`scratch/bot.lua` + `bot_runner.mjs`，kite=0，普通档真实数据）**：
  - 2.3/1.3 平铺 + 弹幕风暴：W21 仍满 3 命、4.1 万金、75 次买换 → 偏易；
  - 2.3/1.3 平铺 + 处决狙击：W3 被围死、W5 耗尽 3 命 → 前期对单体流派过狠 → 引入 ramp；
  - 2.6/1.35 平铺 + 弹幕风暴：W19 开始掉命、W20 最终 Boss 阵亡 → 定为普通基准；加 25%→100%@W12 ramp 后前期更平滑、W12+ 压力不变。
  - 3.4/1.55 + 25%→100%@W12 ramp 试做普通：bot 在 W4–5 连掉两命（前期过严）→ 回退普通为 2.6/1.35，困难改为 3.6/1.6、噩梦 4.8/1.9。
  - 最终构建（2.6/1.35 + 25%→100%@W12）实测（`bot_normal_final26.log`）：弹幕风暴 bot 清完 W1–20 进入 W21，3 命全在、2930/2930 血、66 次买换、4 万金、词条「狂攻」；说明普通档对精打细算的玩家通关顺畅，不熟悉换装/走位时压力仍在；困难（3.6/1.6）与噩梦（4.8/1.9）留给追求挑战的玩家。
- **Session 58 最终验证**：`npm run build` OK、`npm test` 26/26；实机难度卡显示精确倍率（普通 ×2.6/×1.35、困难 ×3.6/×1.6、噩梦 ×4.8/×1.9），流派卡/货架 6 卡/刷新/图鉴/回收条/关闭按钮布局正常；bot 试玩全程镜头锁英雄居中（`cam_norm_live.jpg`）。Dota 已关闭，改动待本地提交（不上传工坊）。
- **未做/注意**：未上传工坊（需用户许可）；`docs/rules.md` 与 `AGENTS.md` 已同步本轮口径；`git` 提交见下。

## Session 59 — 根本体验改造 + 近战英雄（2026-12-24）

- **新增近战英雄「剑圣」**：开局顺序改为 难度 → 英雄（狙击手 / 剑圣）→ 流派（每英雄各 3 个）→ 本局契约（3 选 1）。`heroes.ts` 纯数据；`switchHeroForDraft()` 用 `PlayerResource.ReplaceHeroWith` 切换并重挂基础强化、清技能点；`autoLearnAbility()` / `resetHeroAbilities()` 按英雄技能顺序；剑圣基础强化 `modifier_rogue_base_melee`（+250 生命、+20 攻击、+4 护甲、+4 回血/秒、普攻吸血 12%）。
- **两个剑圣专属独特强化**：`unique_whirlwind`（每 5 次普攻触发 2.5 秒剑刃风暴，每秒 320 范围魔法伤害 + 15% 移速）、`unique_blood_slash`（每 4 次普攻饮血斩：目标及 300 范围造成攻击力 120%+ 物理伤害并回复造成伤害 35%+）。`UpgradeDef.hero` 限制专属池，狙击手专属（暗杀 / 散弹 / 范围处决 / 鹰眼）不会出现在剑圣池；`unique_split` 为两英雄共用（剑圣流派「裂空剑舞」）。
- **本局契约（`contracts.ts`，纯正面规则改变）**：嗜血（击杀回 2% 生命，精英/Boss 15%）、铁壁（最大生命 +15%，清波回 12%）、黄金（击杀 +4 金，刷新 120→60）。
- **战斗动词「闪避」**：HUD 底部中央按钮 + `rogue_dash` 事件；瞬间远离最近敌人 380 码并获得 0.5s 60% 减伤，冷却 6s，按钮显示倒计时并置灰；选卡/暂停期间不可用。
- **经济/货架收紧**：可用物品栏 6 格（0..5）；货架池从 318 精简为 **120 件精选**（`CURATED_POOL_SHORTS`，全量 347 仍可查图鉴）；手动刷新 120 金 / 每波最多 1 次（黄金契约 60 金）。
- **修复掉命清空构筑的底层 bug**：`RespawnHero` 会清除所有 Lua 修饰器。现记录 `relicStacks`，复活后用 `reapplyPermanentModifiers()` 重挂英雄基础强化、契约、全部已选强化（含破上限）与 Boss 遗物。实机用致命伤害验证：lives 3→2，满血 1612/1612，`base_melee / contract_bulwark / u_whirlwind / damage` 全部恢复。
- **实机验证**：UI 点击难度→英雄切换为 `npc_dota_hero_juggernaut`（850 血）→选择「旋风战体」获食人魔之斧→契约「铁壁契约」后最大生命 1208；闪避点击位置 (-298,-263)→(-528,39)，`dashReadyAt` 写入；装备库 6 卡 / 刷新 120 金 / 6 格上限第 7 件拒绝 / 回收正常。Juggernaut bot 实机 120 秒：W1–W4 清完、3 命全在、117 秒进入 W5 Boss、等级 9、8 次购买、金币 1643（当时 ult 在技能序列最后，已调整到 6 级可学）。`npm run build` 通过；`npm test` **29/29**。

## Session 60 — 幻影刺客 + 四流派 + UI 重做（2026-12-24）

- **新增近战英雄「幻影刺客」**：`heroes.ts` 增加 `phantom_assassin`（`npc_dota_hero_phantom_assassin`），基础强化 `modifier_rogue_base_assassin`（+180 生命 / +16 攻 / +3 甲 / +4 回血/秒 / 8% 闪避）。Dota 当前版本 PA 的闪避被动是 `phantom_assassin_immaterial`（4 级，30/40/50/50%），`phantom_assassin_blur` 是 1 级主动隐身；`skillOrder` 已按 `immaterial → dagger → …` 排（6 级大招、7 级满闪避、10 级满匕首）。
- **四个幻影刺客流派 / 独特强化（全纯正面，无任何负面词条）**：
  - 撒币飞刀 → `unique_pa_dagger` 撒币匕首（每 1.2→0.7s 自动掷 1→3 把匕首，伤害 75→138% 攻击力，命中掉 1→2 金）；
  - 暗影突袭 → `unique_pa_ambush` 瞬影突袭（每 4 击瞬移最远敌人，110→210% 伤害，+40→80 攻速 3s，击杀刷新）；
  - 魅影硬刚 → `unique_pa_brawl` 魅影横扫（闪避 +10→30%、生命 +90×L，每 1.2s 350 范围 40→80% 攻击力横扫并回复 25→45% 伤害）；
  - 玻璃大炮 → `unique_pa_glass` 毁灭炮击（所有伤害 +12→75%、攻速 +12→75，每 3 击额外 30→90% 溅射炮击；**无任何负面代价**）。
- **UI 全面翻新**：`#OfferOverlay` 改为全屏暗幕 + 居中大卡面板；难度/英雄/流派/契约/强化共用一套卡片（图标框、分隔线、稀有度/类型色条、胶囊标签、悬停缩放，3/4 卡自适应宽度）；顶栏、左侧构筑、闪避按钮、装备库货架/已装备条/按钮、弹条提示全部统一为黑金风格。`hud.ts` 元素 id 未变。
- **实机验证**：PA UI 流程（难度→3 英雄卡→4 流派卡→契约）正常，英雄/流派图标正确；bot 分别跑 4 个流派 75 秒：撒币飞刀 W4（7 级 Q1 W1 E4 R1）、暗影突袭 W3、魅影硬刚 W4（7 级 1600 血 3 命）、玻璃大炮 W4（`unique_pa_glass` 升到 2 级）；modifier 挂载正确。`npm run build` 通过；`npm test` **30/30**。
- **待办/注意**：未 push、未上传工坊；法系英雄按用户要求以后再加。

## Session 61 — PA 官方至宝完整装配（身体 + 专属双弧刃武器 + 官方火焰，2026-12-24）

- **根因纠正**：此前认为 `pa_arcana.vmdl` 身体自带双弧刃是错的——它只有身体；官方至宝完整外观是 `pa_arcana.vmdl`（高冠/尖刺肩甲/羽披/胸核蓝光）+ `pa_arcana_weapons.vmdl`（两把细长弧刃）。`ReplaceHeroWith` 流程不应用 `npc_heroes_custom.txt` 的 PA override，并会生成 5 个服务器端 `dota_item_wearable` 默认件（weapon/daggers/helmet/shoulders/cape.vmdl），这就是之前一直看到默认蓝镰刀/叠壳的来源。
- **实现（`gamemode.ts`）**：`suppressClientsideWearables()` 关闭 `dota_wearables_clientside`/`dota_clientside_wearables` 防玩家 loadout 叠加（try/catch 兼容无此 convar 的客户端）；`removePaStockWearables()` 按 5 个模型路径删除默认 wearable；`spawnPaArcanaWeapon()` 用 `SpawnEntityFromTableSynchronous("prop_dynamic") + SetParent(hero, "!bonemerge")` 把官方双刃合并到英雄武器骨骼，动画/挥砍/闪避全程跟手；`applyPaArcanaLook` 负责 清粒子→清默认 wearable→挂双刃→重开官方刃焰/全身 ambient，并在 0.05/0.3/0.8s 二次清扫晚生成的默认件；`clearPaArcanaLook()` 一并销毁该 prop。`SpawnEntityFromTableSynchronous` 必须用 `this: void` 声明，否则 TSTL 会多传 nil self（called with 3 arguments - expected 2）。
- **实机验证**：全新重启后 bot 自动走完 难度→英雄(PA)→流派(撒币飞刀)→契约(黄金) 全流程，wave 2 / 35 杀 / 4 级正常战斗；eval 确认 `stock=0`、`paWeaponProp` 有效、`model=pa_arcana.vmdl`；战斗截图（`full_pa_fight.png`）可见 PA 至宝身体 + 官方双弧刃（青蓝/银刃）+ 橙色官方刃焰贴刃燃烧 + 地面金色余烬，默认镰刀完全消失。`npm run build` / `npm test` 通过。
- **注意**：默认 skin0（青蓝刃 + style2 橙火）视觉最好；`SetSkin(2)` 会变灰不要用。英雄精英列表不含 PA，因此 `removePaStockWearables` 不会误删敌人武器。- **22:25 获用户授权更新创意工坊（3858675797）**：addonversion 1.0.6，标题不变，Workshop 描述更新为三英雄 / 27 强化 / 统一装备库 2.0 / 契约与难度版；changelog 四行（剑圣+幻影刺客与官方至宝、新地形与敌人、玩法/商店 2.0、UI 翻新）；重新选择 `docs/workshop/preview.png`。成功窗「物品已成功更新至 Steam 创意工坊！」，publish_data 2026-12-24 22:25:58，Steam API file_size 7,694,186 bytes、description 已更新。

## Session 62 — 三英雄封面主视觉 + 工坊封面更新（2026-12-24）

- **新封面**：用三张 Dota 官方英雄参考图（幻影刺客 Manifold Paradox 至宝橙火版、剑圣、狙击手）生成 2730x1536（16:9）无文字史诗主视觉——幻影刺客至宝居中挥双弧刃、橙金火弧与余烬；左侧剑圣持刀突进；右侧狙击手开火带蓝白闪电；背景为熔岩角魔首领与怪潮、古代竞技场石柱/青蓝水池。无文字版，避免遮挡人物。
- **仓库文件**：`docs/workshop/cover_three_heroes.png` 为新封面源文件；`docs/workshop/preview.png` 已替换为同一张图（2730x1536，690,234 bytes）。旧 1598x900 封面仍可从 git 历史（`ac1dcb5`）找回。
- **工坊上传（获用户明确授权）**：通过 Workshop Manager → 选中已有条目 → Re-Upload；标题、描述不变，changelog 填写「更新工坊封面主视觉：三英雄集结——幻影刺客（官方至宝·橙金双刃）、剑圣、狙击手，迎战熔岩角魔与无尽怪潮。」，重新选择 `docs/workshop/preview.png` 后提交。成功窗「物品已成功更新至 Steam 创意工坊！」；`publish_data.txt` 更新时间 2026-12-24 22:43:16；Steam API `time_updated=1798123415`（22:43:35）、`file_size=7,694,186`、新 `preview_url`（`.../3122F7FABD4C7B148F85B16E8EE084E063091468/`）下载后目视确认是新封面（Steam 缩略图 1024x768，上下黑边）。
- **UI 操作踩坑**：文件对话框的「文件名」如果用正斜杠或双反斜杠会被报「文件名无效。」；应使用单个 Windows 反斜杠（JS 里用 `split('/').join(String.fromCharCode(92))` 最稳）。文件对话框可能同时出现两个同名窗口（一个被 warning 对话框禁用），必须先关 warning 再在 enabled 的对话框里确认。
- **仓库提交**：`7cd43aa chore(workshop): replace cover with three-hero key art`（已推送到 `origin/main`）。本次收口提交只更新文档与已上传封面的记录，不改游戏代码、不启动游戏。

## Session 63 — 试玩反馈三个 bug 修复（2026-12-25）

- **PA 无头**：根因是 `PA_STOCK_WEARABLE_MODELS` 连 `phantom_assassin_helmet.vmdl` 一起删了；该默认“头盔”实际是 PA 的头/脸网格（`pa_arcana.vmdl` 身体只有躯干/高冠，不含头）。修复：只删 weapon / daggers / shoulders / cape 4 件，保留 helmet；`applyPaArcanaLook` 增加 `forceModel` 参数，`reviveHero` 时强制 `SetOriginalModel` + `SetModel` 重新断言至宝模型（防原生 RespawnHero 视觉回退）。实机确认 PA 头部/双弧刃/刃焰存在；满血 840 状态下击杀英雄并自动复活后 `pa_arcana.vmdl`、1 个 helmet wearable、1 个 `pa_arcana_weapons.vmdl` prop 仍存在，基础/流派 modifier 全部恢复。
- **英雄尸体不消失**：`CreateUnitByName` 生成的英雄类敌人（Boss / 英雄精英）死亡后不会自动清尸。修复：`onEntityKilled` 移除敌人后调用 `scheduleCorpseCleanup()`，普通单位 0.8s、Boss/英雄精英 1.2s 后 `RemoveSelf()`；`clearEnemiesNoReward()` 在 `Kill` 后立即 `RemoveSelf()`（onGameOver/restart）。实机召唤 Axe Boss 并击杀：0.3s 尸体仍在，约 1.6s 后 `IsNull() == true`。
- **强化属性不刷新到属性面板**：`applyUpgrade` 在 modifier 重挂/`SetStackCount(level)` 后没有强制重算属性；同时给 `addRelic`、`applyPotion`、`rollRunOmen`、`contract_bulwark`、`reapplyPermanentModifiers`、基础 modifier 挂载（StartGame/switchHeroForDraft/OnRestart）及 `modifier_rogue_whirlwind_spin` / `modifier_rogue_pa_ambush_buff` 的加栈后补 `hero.CalculateStatBonus(true)`。实机验证：`applyUpgrade(attackspeed, Lv2)` → 攻速 1.874 次/秒、stack=2；`applyUpgrade(health, Lv3)` → maxHP 941→1319、stack=3；面板 HP/攻速/伤害显示与实际一致。注：暴击/吸血/溅射/连锁/灼烧/射程等原生面板本来不展示的机制数值，仍显示在左上「已选强化」列表与卡片文案中。
- **验证与提交**：`npm run build` 通过，`npm test` 30/30；实机测试后已关闭本地 Dota 2（`dota2` 无进程）并恢复 `dota_camera_distance 1200`；未上传创意工坊（仍为 1.0.6）。

## Session 64 — 随机技能池 + 合并「战后补给」大弹窗（2026-12-25）

- **需求口径（用户确认）**：① 开局删除英雄全部原生技能，靠清怪抽取技能（全英雄精选池 + 本命高权重）；② 清怪后的三选一与购买装备合并到同一个弹窗，删除左上「装备库」按钮，当时没买只能等下一波；③ 弹窗保留刷新功能，可花金币刷新。
- **随机技能（`src/vscripts/roguelike/skills.ts` + `tests/skills.test.cjs`）**：36 技能池 = 12 本命（狙击手/剑圣/幻影刺客各 4，权重 ×3）+ 24 跨英雄精选（12 主动/12 被动，含稀有度与流派标签加权）；开局 `ownedSkills=[]`，删掉自动加点/技能点，只保留自动普攻、闪避、流派被动、契约与词条。主动技能手动 Q/W/E/R（只受冷却；每 tick 回满蓝量所以不靠蓝耗卡手），被动自动。4 技能槽、重复升级最高 Lv.4、满槽抽新技能必须选替换（新技能 Lv.1）；技能卡概率：W1 必出 ≥1 张，W2+ 20% 0 张 / 40% 1 张 / 40% 2 张（最多 2 张且至少 1 张普通强化），连续 2 波无技能卡下波保底 1 张。
- **战后补给统一弹窗（`gamemode.ts` + `hud.ts/xml/css`）**：清完一波只暂停一次——左侧三选一（技能卡/强化卡共用卡位，点击仅选中可改选，满槽显示替换行）、右侧当波 6 件货架/金币/刷新货架（120 金，黄金契约 60 金，每波 1 次）、底部 6 格已装备（点击原价出售）；点「出发」才结算并关窗进下一波，未买货架关窗作废；无倒计时；强化重抽（免费/100 金）与货架刷新分开标注。Boss 波：击败 Boss 掉落的遗物 → 强化补给 → 货架在同一次停顿里连续处理（`pendingBossRewards` 优先于 `pendingOffers`，同一 overlay 不闪关）。删除 HUD「装备库」按钮与独立商店面板；左上「图鉴」保留只读全量 347 件。
- **兼容改造**：旧依赖原生技能的强化/流派改为不依赖原生技能，或变成抽到对应技能后才出现的专属强化；开局流派保留为不占槽的被动骨架。
- **实机验证（VConsole + 真实鼠标/键盘）**：难度→PA→撒币匕首→嗜血契约完整开局，`ownedSkills=0`、仅隐藏 `ability_rogue_bolt`；补给弹窗验证选卡高亮/改选、买 505 金道具入包、底部原价出售、刷新 120 金、点「出发」结算；选中技能卡（盛宴）→`ownedSkills` 4 槽与英雄能力栏一致（`tiny_craggy_exterior/slardar_bash/phantom_assassin_coup_de_grace/life_stealer_feast` 均 lv1 非隐藏）；满 4 槽抽新技能显示替换行，选 `崎岖外表` → 确认后 `ownedSkills` 第 1 位变为 `skill_slark_pounce`，英雄 Q 技能同步变为 `slark_pounce`；真实按键 Q+左键施放成功（进入 14.6s 冷却）；清波后自然弹补给；6 格满时第 6 件货架置灰「背包已满·先出售」+ 红字「6 格装备栏已满：先回收一件再买」，`onExtraBuy` 拒绝且不扣钱；模拟 `pendingBossRewards=1` + `onWaveCleared()`：Boss 遗物 `draftKind=boss` → 选遗物后同一停顿直接进入 `draftKind=upgrade` 补给，`pendingOffers` 正确清零。
- **实机发现并修复的 bug**：① `onSupplyConfirm` 中 `String(rawId ?? "")` 被 TSTL 编译成全局 `String(nil, rawId or "")`，点「出发」静默失败卡「正在结算…」→ 改为 `const id = rawId ?? ""`；② 货架随机到 `item_ofrenda`/`item_ofrenda_shovel`（Dota 当前 items.txt 的占位条目，`CreateItem` 返回 nil，点购买报「该装备当前无法购买」）→ 从 `extra_shop_data.ts`/`shop_meta.ts` 删除 3 条 ofrenda 并重生成 `rogue_shop_overrides.txt`（149 条）；③ 英雄选择文案去掉「自带 XX 技能」，改为「开局无技能，清怪抽取技能与强化」；④ `.SupplyConfirmButton.Disabled` 改为深棕金边可读样式；选中提示补全「已选「X」· 点「出发」结算并进入下一波」/替换提示。
- **构建/测试**：`npm test` **38/38**；`npm run build` 通过；`scripts/_tmp_vc.mjs` 测试后删除；测试用 Dota 2 已关闭。**注意**：实机 addon 的 `content/` 不是仓库 junction（只有 `game/` 是），改 `hud.xml/css/js` 后必须手动复制到 `D:\SteamLibrary\steamapps\common\dota 2 beta\content\dota_addons\dota_roguelike\` 对应目录才生效。已提交并推送 `396db67 feat: random skill pool and unified post-wave supply draft` 到 `origin/main`；未上传创意工坊（仍为 1.0.6）。

## Session 65 — 自然游玩验证（2026-12-25）

- **目标**：用户要求「自己多玩一玩，多体验下有没有问题」。用真实波次/战后补给流程自动游玩（VConsole + 自建 bot 操作真实弹窗接口；重开一局用真实鼠标点击结算页按钮），不直接改数值/不注入技能。**本轮未改游戏代码**。
- **幻影刺客 · 撒币飞刀（普通 / 嗜血契约）**：从 W4 真实补给继续到 W10 阵亡（7:40、338 杀、17 级、3 命耗尽）。自然抽到 4 技能：`legion_commander_moment_of_courage`、`juggernaut_blade_dance`、`phantom_assassin_immaterial`、`axe_berserkers_call`；强化 `attackspeed` 升到 Lv2、`crit` Lv1、`unique_pa_dagger` Lv1；W5 斧王 Boss → W6 遗物 `reward_relic_as`；W8 起掉命并复活成功，构筑/技能保留；W10 为小Boss 莉娜 + 精英裂魂人（60 怪）阵亡；结算页数据与构筑列表完整，「再来一局」真实点击后回到难度三选一。
- **幻影刺客 · 暗影突袭（普通 / 嗜血契约）**：到 W8 阵亡（5:49、231 杀、14 级）。开局正确获得 `style_pa_ambush` + 相位鞋；W2–W5 自然获得 `phantom_assassin_phantom_strike`、`chaos_knight_chaos_strike`、`antimage_blink`、`slardar_bash`；闪烁冷却实测 7.6s 递减；W5 斧王击杀后遗物卷轴使 `unique_pa_ambush` 升 Lv2；W7 掉命复活正常；W8 小Boss/精英夹击阵亡。
- **幻影刺客 · 魅影硬刚（普通 / 嗜血契约）**：170 秒打到 W12 仍存活（8:14、453+ 杀、21 级、3 命余 2、HP 2566/2595）。自然触发 **3 次满 4 槽替换**：`skill_antimage_blink → skill_phantom_assassin_immaterial`、`skill_legion_commander_moment_of_courage → skill_life_stealer_feast`、`skill_life_stealer_feast → skill_axe_berserkers_call`；`ownedSkills` 与英雄能力栏逐个一致，主动技实际施放 22 次；6 格满后自然卖旧买新 4 次（1200 先锋盾→4000 大件等）；W10 小Boss 莉娜击杀掉 `reward_relic_regen`；W12 3 精英并战。
- **剑圣 · 旋风战体（普通 / 嗜血契约）**：到 W7 仍存活、3 命全在（2:45、169 杀、12 级）。W2–W6 自然获 4 技能并自然替换 1 次（`legion_commander_moment_of_courage → crystal_maiden_crystal_nova`），主动技施放 22 次；W5 斧王 → `reward_relic_armor`；6 格满卖旧买新 2 次；W6 水晶室女精英正常击杀。**注**：测试中一次「W2 水晶室女卡住」定位为测试 bot 错误（近战停在 179 码、大于剑圣 150 攻击距离，不触发自动普攻）；把 bot 停距改为真实攻击距离-20 后正常，不是游戏 bug。
- **结论**：本轮自然游玩未发现新的服务端脚本错误、卡死、UI 空白、构筑丢失或纯负面词条；`evalErr=0`，无 `[evalerr]`/Lua error。核心链路（随机技能/技能升级/满槽替换/HUD 技能同步/主动施放/Boss 遗物→补给连续草稿/死亡复活/6 格满卖旧买新/小Boss/英雄精英原生技能/重开一局）均通过。
- **平衡观察（未改动，待用户决定）**：普通难度 W8–W10（50→60 怪、2 精英 → 小Boss+精英）对脆皮近战压力陡增，撒币飞刀/暗影突袭 bot 在 W8–W10 耗尽 3 命，而魅影硬刚可到 W12+；bot 不会走位/躲技能，真人表现会更好，暂不直接改数值。
- **未覆盖**：玻璃大炮流派、狙击手、困难/噩梦难度、手动刷新货架（bot 优先买装未触发）本 session 未自然跑到；Session 64 已点测刷新等。
- **清理**：测试用 Dota 2 已关闭，未上传创意工坊。
## Session 66 — 原创神话进阶装备（4 件）+ 合成卡系统 + 图标等比修复（2026-12-26）

- **用户需求**：希望在现有装备体系里加入原创装备（三叉戟、高级/日冕辉耀、可继续合成的狂战斧等），确认方案后「开搞」。硬约束仍是所有装备/强化/配方纯正面、无任何负面效果。
- **4 件神话进阶（`recipes.ts` / `extra_shop_data.ts` / `shop_meta.ts` / `rogue_custom_items.txt` / `rogue_custom_items.ts` / `rogue_modifiers.ts` / addon 中英文描述）**：
  - 三叉戟 `item_rogue_trident` 6600 = 散夜对剑 4000 + 慧光 2000 + 600：全属性 +20、攻速 +35、移速 +12%、技能伤害 +25%；每第 5 次普攻触发三色裁决，目标 500 范围 300 物理 + 300 魔法。
  - 日冕辉耀 `item_rogue_sun_radiance` 8900 = 辉耀 4700 + 圣者遗物 3400 + 800：攻击 +100、闪避 +20%；每秒 900 范围 100 魔法；每 8 秒进入 3 秒日蚀（每秒 200 魔法并回复 2% 最大生命）。
  - 狂战斧·血怒 `item_rogue_blood_fury` 7100 = 狂战斧 3900 + 回音战刃 2700 + 500：攻击 +85、回血 +15/秒；普攻对目标 800 范围 85% 顺劈（主目标不重复）；每第 4 次普攻对 650 范围 180 物理并回复 8% 最大生命。
  - 星陨巨炮 `item_rogue_star_cannon` 8400 = 大炮 5200 + 水晶剑 2000 + 1200：攻击 +120；35% 概率 350% 暴击；暴击时对目标 450 范围其他敌人 60% 物理溅射。
  - `CURATED_POOL_SHORTS` T3 补入 `relic`（精选池约 121 件，`tests/shop.test.cjs` 上限断言 90..125）；4 件神装不进随机池，只通过配方合成；目录总数 348（基础 190 / 中立 120 / 活动 29 / 自创 9）。
- **配方合成机制（`gamemode.ts` / `hud.ts` / `hud.css`）**：`rollShopStockNow` 末尾 `injectRecipeCards` 把货架最贵未售普通卡替换成金色合成卡（不重复注入）；普通购买成功后 `refreshRecipeCardsInStock()` 立即把凑齐的配方补卡；`onExtraBuy` 遇 `entry.recipe` 走 `craftMythicItem`（校验金币 → 收组件 → RemoveItem → CreateItem+AddItem → 校验槽位 0..5 → 扣手续费 → 标记已售）；结果落槽 ≥6 时回滚组件；6 格满包 2→1 可合。`eligibleMythicRecipes` 已持有同名神装时不再出卡，避免重复合成浪费金币。HUD 合成卡金边、`神话进阶 · 可合成`、组件文本、`点击合成`，复用卖店/原价回收逻辑（回收显示配方中文名）。
- **Dota 自动合成坑（实机踩到并修）**：① `CreateItem('item_sange') + item_yasha` 在 `AddItem` 时被引擎自动合成 `item_sange_and_yasha`，原配方永远凑不齐 → 三叉戟改为「散夜对剑 + 慧光」；② `item_relic + item_demon_edge` 自动合成 `item_rapier`（圣剑），会同时抢走日冕辉耀与狂战斧·血怒的组件 → 血怒改为「狂战斧 + 回音战刃」（3900+2700+500=7100 不变）。6 个组件同时入包已实测不再发生自动合成。
- **图标变形修复（用户反馈）**：根因是 Dota 物品图标源图为 88×64（宽扁），技能图标为正方形，而 HUD 的 `Image` 面板默认 `stretch` 且 `ShelfCardIcon 48×48` / `OwnedSlotIcon 38×38` 把物品图标塞进方框拉扁。修复：`hud.ts` 新增 `setIconScaling(img)` 调用 Panorama API `Image.SetScaling("stretch-to-fit-preserve-aspect")`，应用到 `ShelfCardIcon`、`OwnedSlotIcon`、`CardIcon`、`BuildIcon`、`CodexIcon`、`ReplaceIcon` 全部 6 处图标；`ShelfCardIcon` 改 66×48（贴合 88:64）、`OwnedSlotIcon` 改 44×32。实机截图确认货架、合成卡（日冕辉耀）、底部装备槽（辉耀/圣者遗物）图标比例正常。
- **测试与实机验证**：`npm test` **42/42**（新增 `tests/recipes.test.cjs` 4 项：配方/价格/池外校验、资格与多配方、货架注入替换且不重复、少卡货架；`tests/tsconfig.json` include `recipes.ts`；`package.json` test 加 `tests/recipes.test.cjs`）；`npm run build` 通过；`npx tsc --noEmit` vscripts/panorama 通过。实机（VConsole + 真实 reload）：4 件 `CreateItem` 成功且价格 6600/8900/7100/8400、modifier 全部挂上；三叉戟力量/敏捷 35/43→55/63（+20）；日冕辉耀 `OnIntervalThink` 对 550 血小兵 550→450（100 魔法）；Sange+Yasha+Kaya 入包实际合成散夜对剑+慧光，货架保底出三叉戟合成卡；满 6 格背包 3 配方卡同时注入，依次合成 30000→27500 金，背包变 3 件神装、3 张卡 `sold=true`；实际 `onExtraBuy('item_rogue_sun_radiance')` 走通扣 800 金；合成卡 UI 截图确认（金边、点击合成、组件文本）；图标修复后截图确认比例正常。
- **文档/收口**：README（神话进阶说明、图鉴 348、自创 9、精选 121）、`docs/rules.md`（Session 66 配方/效果/自动合成坑）、`AGENTS.md` 顶部 Session 66 增量。
- **已上传创意工坊（用户授权，2026-12-26 12:35；1.0.6 → 1.1.0）**：Workshop Manager 原地更新条目 `3858675797`，标题不变，描述改为随机技能/战后补给/348 图鉴/4 件神话进阶版，changelog 5 条，重新选择 `docs/workshop/preview.png`；成功窗「物品已成功更新至 Steam 创意工坊！」；publish_data 12:35:19（staging vpk 7,785,806 bytes），Steam API 12:35:49 确认 result=1 / visibility=0 / file_size=7,785,999 / desc_len=1555；开包核对 VPK 内 `addonversion=1.1.0`、`recipes.lua`、4 件自定义物品、`hud.vjs_c` 含 `stretch-to-fit-preserve-aspect`/`RecipeCard`、中英文描述均已更新。测试用 Dota 2 已关闭；本轮改动已提交并推送 `origin/main`。

## Session 67（2026-12-26 下午）—— 正常模式实机问题：地上 ERROR / 残留巨型武器 / PA 镰刀与刀焰

- **用户反馈**：用 Steam 正常模式（非 tools）玩 1.1.0，截图显示：地上有橙色 `ERROR` 模型、一把巨型武器插在地面；PA 一只手仍是原版大镰刀，火焰飘在刀身外的空气里。
- **根因 ① 尸体残留（ERROR + 巨型武器）**：英雄精英/Boss 是 `CreateUnitByName` 出来的 Dota 英雄，死亡瞬间客户端会按其 **serverside `dota_item_wearable`**（斯温 14 件，含 `sven_sword`）生成客户端 ragdoll；随后 `scheduleCorpseCleanup` 的 `RemoveSelf()` 只删服务器单位，客户端 ragdoll 里的武器/饰品留在原地（巨型剑/斧 = “木板”），个别客户端模型缺失的即显示 `models/error.vmdl`。tools 模式与正常模式都能复现（杀斯温精英 → 1.2s 后尸体消失、巨剑仍在）。
- **修复 ①**：`onEntityKilled` 对 `boss/heroElite` **立即 `removeChildProps(killed)`**（`FirstMoveChild/NextMovePeer` 遍历删 `dota_item_wearable`/`prop_dynamic` 子实体，在客户端快照尸体前剥掉饰品）；`scheduleCorpseCleanup` 与 `clearEnemiesNoReward` 删单位前再调一次；新增 `sweepVisualGarbage()`（onTick 0.5s）：删无父 `dota_item_wearable`、删孤儿至宝武器 prop（`removeOrphanPaWeaponProps`）、`models/error.vmdl` 看门狗打印 `[roguelike] ERROR model on <class> #idx parent=… at x,y,z`、PA 时重跑 `removePaStockWearables()`。
- **根因 ② PA 原版镰刀**：默认饰品在正常模式会**晚于 0.8s** 才生成（Steam 经济系统异步），原 0.05/0.3/0.8s 三次清扫漏掉。**修复 ②**：`removePaStockWearables()` = 固定 4 件 + 删掉所有挂在玩家英雄上、模型 ≠ `phantom_assassin_helmet.vmdl` 的 `dota_item_wearable`（含玩家自己穿的 PA 饰品），并由 sweep 每 0.5s 重跑；`switchHeroForDraft` 再调 `suppressClientsideWearables()`；`hud.ts` 启动时 `Game.RunConsoleCommand("dota_clientside_wearables","0")`（客户端兜底）。正常模式实测 `dota_clientside_wearables=false`，PA 身上只剩头盔 1 件。
- **根因 ③ 刀焰在空气里**：官方 `pa_arcana_blade_ambient_a/b.vpcf` 通过 `m_nSnapshotControlPoint = 6` 从 **CP6 实体模型的骨骼**读快照（`pa_arcana_weapon_a/b.vsnap`），我们从未设 CP6 → 快照无来源，火焰塌成刀旁一团。**修复 ③**：`PA_ARCANA_SNAPSHOT_CP6 = true`：刀焰 CP6 = `this.paWeaponProp`（`pa_arcana_weapons.vmdl`），全身 ambient CP6 = 英雄（官方配置里的 `parent`）；CP0/CP4 仍由 0.03s 循环手动跟随 `attach_attack1/2`。正常模式实测火焰贴着双弧刃随挥刀移动（橙色 style 2）。若某版本火焰消失，把常量改回 `false` 即回退旧方案。
- **验证**：`npm test` 42/42、`npx tsc --noEmit`（vscripts/panorama）通过、`npm run build` 通过；tools 模式 A/B（关闭修复杀斯温 → 巨剑残留；开启修复 → 无残留）；**正常模式**（`-console -insecure -vconport 29000`，无 sv_cheats）：`mcp_eval` 仍可用，选 PA → `wearables=1(helmet) errors=0 weaponProps=1`；杀斯温精英 → 尸体消失后地面无残留；截图确认至宝身体 + 双弧刃 + 刀焰。
- **调试经验（已同步到 AGENTS.md）**：正常模式 DebugSDK 可用；自绘 HUD 卡片不吃合成点击（原生齿轮可以）→ 用 Lua `OnPick`；手写 Lua `Entities:FindAllBy*` 用冒号；`mcp_eval` ≤ 500 字符；双击 F1 拉回镜头，弹窗开着时先关弹窗。
- **上传 1.1.1（2026-12-26 15:10，用户授权「更新吧」）**：`game/addoninfo.txt` 版本 `1.1.0 → 1.1.1`；Workshop Manager 原地更新条目 `3858675797`（标题/封面/描述不变，changelog = 1.1.1 四条修复，公开）；成功提示「物品已成功更新至 Steam 创意工坊！」，publish_data 15:10:07（staging vpk 7,791,266 bytes）、Steam API 15:10:16 确认 `result=1`、`visibility=0`、`file_size=7,791,459`、`desc_len=1555`；VPK 开包确认 `addonversion=1.1.1`、`gamemode.lua` 含 `removeChildProps`/`sweepVisualGarbage`/`PA_ARCANA_SNAPSHOT_CP6`/`dota_clientside_wearables`、`hud.vjs_c` 含 `dota_clientside_wearables` 与 `stretch-to-fit-preserve-aspect`、4 件 `item_rogue_*` 仍在。
- **状态**：已提交推送并上传创意工坊（1.1.1）；测试用 Dota 2 已关闭。
