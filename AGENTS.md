# AGENTS.md — Dota 2 Roguelike 开发指南（给 AI 助手 / 新会话）

> 本文件位于仓库根目录，会被 DeepSeek Harness 当成本工作区的自动指令加载。
> 新会话请先读本文件；玩法与用户向说明见 [README.md](README.md)，历史记录/踩坑见 [STATUS.md](STATUS.md)。
>
> **Session 50 口径**：规则/关键词见 [docs/rules.md](docs/rules.md)，数值唯一来源 `src/vscripts/roguelike/upgrade_values.ts`；强化共 21 个（17 常规 + 3 开局独特 + 范围处决），**每清完一波给三选一（不按等级给）**；稀有度真权重 5/3/2；每局 1 次免费重抽（之后 100 金）；每局随机 1 条环境词条（10 条）；`rogue_hud.build` 单独 net table + `rogue_client_ready` 握手（无 2s 重发）；新增 5 个机制型强化（focus/last_stand/hunter_quest/proc_mastery/crit_convert）、规则/图鉴按钮、伤害飘字。`npm test` 为纯逻辑测试。下文 §3/§5 中「升级给卡 / 每 15 秒一波 / 旧 Boss 轮换 / 选卡暂停」等旧描述已过时。
>
> **Session 53 增量（优先）**：18 个放大版 Dota 英雄精英 + 13 种中立怪 + 6 英雄 Boss（见文末「Session 53 增量」）；地图换了两阶悬崖/水池/铺石广场新地形（`SPAWN_RADIUS_MAX=4500`）；**扩展装备 157 件不在 F4 原生商店里**，而在 HUD 左上「装备库」面板（`extra_shop_data.ts` + `rogue_extra_buy` + `rogue_hud.extrashop`，原生金币）；`shops.txt` 保持原版 + 3 个药水。
>
> **Session 58 口径**：商店 2.0（每波 6 件随机纯正面货架、全量只读图鉴 347 件、流派/已选强化标签加权、已装备原价回收）；开局先选**难度**再选**流派**；环境词条**全部纯正面**（用户硬偏好：装备/词条不得有任何负面效果）；规则见 [docs/rules.md](docs/rules.md)，详见文末「Session 58」。
>
> **Session 64 口径**：当前版本 **1.1.0**，Steam 创意工坊公开条目 `3858675797`（1.1.0 于 2026-12-26 12:35 上传；封面仍为 2026-12-24 22:43 三英雄主视觉 `docs/workshop/preview.png` / `cover_three_heroes.png`）。
> - **三英雄**：狙击手（远程，3 流派）、剑圣（近战，3 流派）、幻影刺客（近战，4 流派：撒币飞刀/暗影突袭/魅影硬刚/玻璃大炮）；开局顺序 **难度（普通/困难/噩梦）→ 英雄 → 流派 → 本局契约（3 选 1）**。共 **27 强化**（9 独特、5 级进化）、10 条纯正面环境词条、3 契约；所有装备/词条/契约**绝无负面效果**。
> - **随机技能 + 战后补给（Session 64）**：开局 **0 原生技能**（删自带 4 技能/技能点，只保留自动普攻/闪避/流派被动/契约/词条）；36 技能池 = 12 本命（权重 ×3）+ 24 精选通用；主动 Q/W/E/R 手动、被动自动、只受冷却（每 tick 回满蓝）；**4 槽、Lv.4 上限、满槽需替换**；技能卡 W1 必出、W2+ 40%~50%、连续 2 波无技能下波保底。清完一波只暂停一次弹出 **「战后补给」大弹窗**：三选一（技能/强化共用卡位，点选可改选）+ 当波 6 件货架 + 6 格原价出售 + 刷新货架，点「出发」结算；**左上「装备库」按钮/面板已删**（左上仅重开/规则/图鉴），原生 F4 商店仍移除；Boss 遗物→补给→货架同一停顿连续处理（`pendingBossRewards` → `pendingOffers`）。
> - **地图/画面**：半径 2000 圆形竞技场（岩环 + 边缘装饰；**禁止再用 setTileset/setWater 画色块**）；小地图 `pos_x -3000 pos_y 3000 scale 5.8594`。HUD/选卡/补给弹窗为黑金风；狙击手穿亚达兰封锁舰传说饰品；**幻影刺客官方至宝** = `pa_arcana.vmdl` 身体 + 运行时 `spawnPaArcanaWeapon()` 绑定 `pa_arcana_weapons.vmdl` + 官方刃焰/全身余烬粒子（默认蓝刃橙火；保留 `phantom_assassin_helmet.vmdl` 头网格）。
> - **验证状态**：`npm run build` OK，`npm test` **38/38**（Session 64）；实机走通随机技能、4 槽替换、主动技能 Q 施放、满 6 格置灰、Boss 遗物→补给续接。**未经用户许可不得上传工坊**；**用户要自己玩游戏时不要启动/attach 游戏、不要 build 或 map_compile**。详见文末「Session 64 增量」。
>
> **Session 66 增量（最新口径）**：当前版本 **1.1.0**（2026-12-26 12:35 用户授权上传，Steam 创意工坊公开条目 `3858675797`）。新增 **4 件原创「神话进阶」神装 + 配方合成系统**（`recipes.ts` / `extra_shop_data.ts` / `shop_meta.ts` / `rogue_custom_items.txt` / `rogue_modifiers.ts` / `gamemode.ts` / `hud.ts` / `hud.css`）：
> - 配方：三叉戟 = 散夜对剑 + 慧光 + 600（6600）；日冕辉耀 = 辉耀 + 圣者遗物 + 800（8900）；狂战斧·血怒 = 狂战斧 + 回音战刃 + 500（7100）；星陨巨炮 = 大炮 + 水晶剑 + 1200（8400）。全部纯正面；`CURATED_POOL_SHORTS` 增补 `relic`（121 件），4 件神装不进随机池。
> - **Dota 自动合成坑（实测）**：`item_sange + item_yasha → item_sange_and_yasha`；`item_relic + item_demon_edge → item_rapier`。配方必须避开会被引擎自动吃掉的跨组件组合（所以三叉戟写「散夜对剑 + 慧光」，血怒写「狂战斧 + 回音战刃」）。
> - 流程：`rollShopStockNow` 末尾用 `injectRecipeCards` 把最贵未售普通卡替换成金色【可合成】卡；普通购买后 `refreshRecipeCardsInStock()` 立即补卡；`onExtraBuy` 遇 `entry.recipe` 调 `craftMythicItem`（扣金币、收组件、`CreateItem + AddItem`，结果落到槽 0..5 才提交，否则回滚组件）；`eligibleMythicRecipes` 已持有同名神装时不再出卡。6 格满包合成 2→1 已实测可成。
> - HUD：`hud.ts` 所有图标 `Image` 统一 `SetScaling("stretch-to-fit-preserve-aspect")`（Dota 物品图标是 88×64，原先塞进 48×48/38×38 方框会被拉扁）；`ShelfCardIcon` 66×48、`OwnedSlotIcon` 44×32；合成卡 `.RecipeCard` 金边 + “神话进阶 · 可合成” + 组件文本。`npm test` **42/42**（新增 `tests/recipes.test.cjs`）；`npm run build` 通过；实机验证 4 件物品加载/modifier 挂载、三叉戟全属性 +20、日冕辉耀 tick 100 伤害、三叉戟与 3 件神装满包合成、真实 `onExtraBuy` 路径与合成卡 UI 截图。
> - **已上传创意工坊 1.1.0（2026-12-26 12:35，用户授权）**：条目 `3858675797` 原地更新；描述改为随机技能/战后补给/348 图鉴/4 神话进阶版（1555 字），changelog 5 条，重新选择 `docs/workshop/preview.png`；成功窗确认，publish_data 12:35:19，Steam API 12:35:49 确认 result=1/visibility=0/file_size=7,785,999；VPK 开包确认 `addonversion=1.1.0`、`recipes.lua`、4 件自定义物品、`hud.vjs_c` 缩放修复与合成卡均在包内。**仍须记住：未经用户许可不得上传工坊。**
>
> **Session 67 增量（2026-12-26 下午，已上传 1.1.1）**：用户在**正常模式**（Steam 启动、非 tools）玩 1.1.0 后反馈「地上有橙色 ERROR 字样 + 巨型武器插在地上 + PA 一只手仍是原版镰刀 + 火焰飘在刀身外的空气里」。根因与修复（`gamemode.ts` / `hud.ts`；**15:10 已用 Workshop Manager 原地更新 3858675797 → 1.1.1**，公开，changelog 4 条修复；`addonversion=1.1.1`）：
> - **尸体残留**：英雄精英/Boss（`CreateUnitByName` 的 Dota 英雄）死亡时，客户端会按其当前 **serverside `dota_item_wearable`**（斯温 14 件，含 `sven_sword`）生成客户端 ragdoll；之后 `RemoveSelf()` 只删服务器单位，客户端 ragdoll 里的武器/饰品会**留在原地**（巨型剑/斧 = 用户看到的“木板”），个别客户端模型加载失败的就显示 `models/error.vmdl` 橙色 ERROR。修复：`onEntityKilled` 对 `boss/heroElite` **立即 `removeChildProps(killed)`**（遍历 `FirstMoveChild/NextMovePeer` 删 `dota_item_wearable`/`prop_dynamic` 子实体），`scheduleCorpseCleanup`/`clearEnemiesNoReward` 删单位前再删一次；新增 `sweepVisualGarbage()`（onTick 每 0.5s）：清无父的 `dota_item_wearable`、清孤儿至宝武器 prop、看门狗打印 `ERROR model on <class>`、PA 时反复 `removePaStockWearables()`。正常模式实测：杀斯温精英 → 尸体消失后地上无残留。
> - **PA 原版镰刀**：默认饰品在正常模式会**晚于 0.8s** 才生成（Steam 经济系统异步），原 0.05/0.3/0.8s 三次清扫漏掉；现 `removePaStockWearables()` 改为「固定 4 件 + 删掉所有挂在玩家英雄上、模型 ≠ `phantom_assassin_helmet` 的 `dota_item_wearable`」（也覆盖玩家自己穿的 PA 饰品），并由 sweep 每 0.5s 重跑；`switchHeroForDraft` 再调一次 `suppressClientsideWearables()`；`hud.ts` 启动时 `Game.RunConsoleCommand("dota_clientside_wearables","0")`（客户端侧兜底）。正常模式实测 `dota_clientside_wearables=false`、PA 身上只剩头盔 1 件、无镰刀。
> - **刀焰飘在空气里**：官方 `pa_arcana_blade_ambient_a/b.vpcf` 用 `m_nSnapshotControlPoint = 6` 从 **CP6 实体的模型骨骼**读快照（`pa_arcana_weapon_a/b.vsnap`），我们之前从未设 CP6 → 快照无来源，火焰塌成刀旁一团。现 `PA_ARCANA_SNAPSHOT_CP6=true`：刀焰 CP6 = `this.paWeaponProp`（`pa_arcana_weapons.vmdl` prop），全身 ambient CP6 = 英雄（官方配置 `parent`）。正常模式实测火焰贴着双弧刃随挥刀走（橙色 style 2）。若某版本火焰消失，把该常量改回 `false` 即回到旧的纯 CP0/CP4 手动驱动。
> - **调试经验**：① 正常模式用 `-console -insecure -vconport 29000` 启动（不要 `-tools`/`sv_cheats`）时 **DebugSDK 的 `mcp_eval` 仍可用**（`pcall(require,"mcp_debug")` 不依赖 tools），所以 `playtest/evalfile.mjs` 照常驱动；② 正常模式下**自绘 HUD 的卡片不响应 `mouse_event`/`SendInput` 合成点击**（原生齿轮可以），要用 Lua `OnPick` 选卡；③ 手写 Lua 里 `Entities:FindAllByClassname` 必须用冒号（TSTL 编译出来也是冒号）；④ `mcp_eval` 命令 > ~500 字符会被丢弃，脚本拆短；⑤ 双击 F1（`dota_shot_f1.ps1`）可把镜头拉回英雄，弹窗开着时 F1 无效，先 `onSupplyConfirm`/`OnPick` 关掉。

## 0. 一句话

**Dota 2 自定义游戏（类吸血鬼幸存者动作肉鸽，单人 MVP 已完成并上架创意工坊 1.0.6）**：TypeScript（tstl → Lua VScript）+ Panorama HUD，使用 Dota 2 Workshop Tools 运行。三英雄（狙击手 / 剑圣 / 幻影刺客）多流派、难度+契约开局、27 强化三选一、统一黑金装备库、20 波 + 无尽、18 英雄精英 / 13 中立怪 / 6 英雄 Boss；原生人物 HUD/小地图/6 格物品栏/原生金币；狙击手亚达兰饰品、幻影刺客官方至宝完整装配。仓库：<https://github.com/ylzf0000/Dota2_Roguelike>（public，`main`）。

## 1. 用户已确认的设计方向（不要擅自改）

- 玩法：**类幸存者俯视角动作肉鸽**（自动攻击 + 波次刷怪 + 升级三选一 + 满级进化 + Boss）。**用 Dota 原生英雄经验/等级**（击杀给原生 XP；强化改为**每清完一波**给一次三选一，Session 9 起不再按等级给）。自绘顶栏只显示 波次 / 击杀 / 时间 / 复活（**不要**再显示自建「等级」/XP 条——用户说看不懂让删了）。**无战争迷雾**（`SetFogOfWarDisabled(true)`，整图可见）。
- 第一版：**单人**（联机以后再说）。
- 美术：**原生 Dota 英雄 / 单位 / 特效 / 饰品**（不引入原创模型/贴图）。
- 成长：**数值强化 + 技能进化**（多数强化 5 级，满级触发进化）+ **统一装备库随机货架**（纯正面 120 件精选池、6 格物品栏、原价回收；**原生 F4 商店已移除**）。
- UI（用户明确要求）：**保留原生人物面板（头像/血蓝/技能）、小地图、6 格物品栏、原生金币**；自绘 HUD/选卡/装备库/结算统一为**黑金风卡片**（Session 60 重做）。原生 F4 商店与 native shop 按钮已移除，**不要自绘旧式商店或恢复自建金币**。
- 外观（用户确认）：**狙击手用「亚达兰封锁舰传说」Tales of the Ardalan Interdictor**（不是 Odogaron；英文叫 Ardalan，用户口中的“亚特兰蒂斯/亚达兰”就是它），经 `npc_heroes_custom.txt` 的 `Creature/AttachWearables/ItemDef` 挂载，换套装要改 KV 并重启游戏。**KV 注释必须纯 ASCII**。**幻影刺客用官方至宝 Manifold Paradox**：运行时 `pa_arcana.vmdl` 身体 + `pa_arcana_weapons.vmdl` 专属双弧刃 + 官方刃焰/全身余烬粒子（默认 skin0 蓝刃橙火）；不要再用默认蓝镰刀或额外叠壳道具。
- 沟通语言：**中文**。
- 用户希望后续在新会话里以本目录为工作区继续；**任何重要状态/决定/踩坑都要写进本目录的文档**（本文件 / STATUS.md / README.md）。
- 用户希望 AI 干活时**不长期占用屏幕/抢焦点**（要看剧）：见 §6「无头/后台运行」。

## 2. 环境事实（本机）

| 项 | 值 |
| --- | --- |
| 工程/仓库 | `D:\Github\Dota2_Roguelike`（addon 名 `dota_roguelike`，地图 `rogue_arena`） |
| Dota 2 安装 | `D:\SteamLibrary\steamapps\common\dota 2 beta`（C 盘那个 `C:\Program Files (x86)\Steam\...\dota 2 beta` 是残缺目录，**别用**） |
| 关键程序 | `...\dota 2 beta\game\bin\win64\{dota2.exe, resourcecompiler.exe, vconsole2.exe, dmxconvert.exe}` |
| Node / npm | Node v22.14.0（要求 ≥18）/ npm 11.15.0 |
| MCP 仓库（**用户自己的 fork**） | 本地 `D:\Github\Dota2_Workshop_MCP`（已 `npm install` + `npm run build`，入口 `dist\index.js`）；GitHub：<https://github.com/ylzf0000/Dota2_Workshop_MCP>（fork 自 `ex3lite/Dota2_Workshop_MCP`）。`origin` = 用户 fork（以后 MCP 的提交都推这里，`main` 已跟踪 `origin/main`）；`upstream` = 原作者 ex3lite。本地 `main` 头 = `6979479`（含下面两处修补，已推送）。 |
| 本机 Dota 2 的 addon 目录 | `...\game\dota_addons\dota_roguelike` 与 `...\content\dota_addons\dota_roguelike` |
| 工程内 `game/`、`content/` | `game/` 是指向实机 addon game 目录的 **junction**；`content/`（Session 64 实测）**不是 junction**，只是仓库内副本——改 `hud.xml/hud.css/hud.js` 后必须手动 `Copy-Item` 到真实 addon `content\dota_addons\dota_roguelike\...` 才生效 |
| DSH MCP 配置 | `C:\Users\84978\.dsh\profiles\desktop\cordis.patch.yml`（末尾 `- insert: mcp-dota2-workshop`，`serverName: dota2`，`env.DOTA2_PATH`、`env.DOTA2_ADDON_DIR: D:\Github\Dota2_Roguelike`） |
| Dota 2 日志/截图 | 控制台经 VConsole 端口 `29000`；游戏内截图目录 `...\game\dota\screenshots` |

### MCP 工具（`mcp__dota2__*`）常用
`dota_doctor`、`addon_build`、`addon_launch_custom_game {map:"rogue_arena"}`、`dota_restart_game {map:"rogue_arena"}`、
`dota_reload_scripts {build:false}`、`dota_status`、`dota_debug_dump {section:"state"}`、
`dota_lua_eval {code:"..."}`、`dota_read_console_log {grep:"roguelike"}`、`dota_screenshot {method:"window"}`、
`dota_click {nx, ny}`、`dota_focus_window`。
（还有 `lua_api_search`/`lua_api_get`/`docs_search`/`base_kv_entry`/`vpk_find`/`map_*`/`scaffold_*` 等 100+ 工具。）

### 对 MCP 源码的修补（已在用户 fork 的 `main` 里，commit `6979479`）
1. `src/dota/process.ts`：`run()` 里 Windows 下 spawn `.cmd/.bat`（`npm.cmd`）需 `shell: true`，否则 Node 22 报 `EINVAL`（`addon_build` 失效）。
2. `src/dota/launch.ts`：启动参数加 `-disable_stall_monitor`（见踩坑）。
- 这两处已提交到用户 fork（`ylzf0000/Dota2_Workshop_MCP`）并编译进 `dist/`。**以后改 MCP：直接改 `D:\Github\Dota2_Workshop_MCP` → `npm run build` → `git -c http.proxy=http://127.0.0.1:7897 push origin main`**（`origin` 已是用户 fork，普通 push 即可；不用再动 `upstream`）。要同步原作者更新用 `git -c http.proxy=http://127.0.0.1:7897 fetch upstream` 后 merge/rebase。
- 改完 MCP 源码要 `npm run build` 并重启其 node 进程（杀进程后 DSH 的 MCP client 会自动重连）；DSH 配置里的路径/入口没变（`D:\Github\Dota2_Workshop_MCP\dist\index.js`）。
- 若把 fork 重装/重新 clone：`npm install` + `npm run build`；fork 的 `main` 已含上述修补，不用重打。

## 3. 当前状态（MVP + 原生商店 + 人物UI/小地图 + 亚达兰饰品 均已完成并验证）

**功能完整**：开局强制 Sniper → 传送到地图中心 → 自动攻击 → 2s 间隔刷怪 → 每 15s 下一波 → 每 5 波 Boss
→ 击杀得 **Dota 原生经验/等级** + Dota 原生金币 → 每升 1 级弹三选一强化卡 → 点选应用 modifier → 满级进化
→ F4 打开 **Dota 原生装备商店**，**右键**点装备直接购买（原生金币/原生价格；通用模式 → 什么都能买）
→ 死亡结算面板 → 点"再来一局"重开（`ReplaceHeroWith` 换新英雄 1 级；清空升级、装备/金币）。
HUD：自绘顶栏（波次/击杀/时间）、波次/BOSS 横幅、镜头锁英雄；**无迷雾（全图可见）**；
保留原生人物面板/小地图/6 格物品栏/原生商店/原生金币/quickbuy。
狙击手 = KV `AttachWearables` 亚达兰；⚠️ 但玩家自己的饰品会混穿（见 §7 混穿，未解决）。

**已实测通过**（MCP 驱动，服务器 Lua + 窗口截图/日志确认）：
- `dota_doctor` 全 OK、`addon_build` OK、游戏进入 `state=10`（IN_PROGRESS）且 DebugSDK attached。
- 自动试玩（不操作移动，按优先级选卡）打到 **wave 11 / level 10 / 98 杀**后阵亡；wave 5、wave 10 的 Boss 正常刷出并被击杀。
- 三选一卡牌 UI（3 张、稀有度边框、Lv.x→x+1/max、描述、进化标记）截图确认；用 `dota_click` 点中卡/左卡都成功触发选卡。
- 升级 modifier 生效：鹰眼让攻击距离 550→630；体魄让 maxHP 580→700；splash/attackspeed/crit 均可叠层。
- "再来一局"按钮（旧版坐标 `nx=0.5, ny=0.562`）点击成功：清空升级、回第 1 波、满血、英雄回中心。
- 镜头锁定生效（英雄在屏幕中央）。
- **原生商店**（Session 6 最终）：地图里 `ent_dota_shop` + `setupNativeShop()` 的 trigger → 客户端/服务器 `IsInRangeOfShop` 都为 true；F4 打开；**右键**点铁树枝干 → 金币 179→124(−55)、`item_branches` 进槽 0；用户也手动右键买过（金币扣了、背包有树枝/加速手套）。`OnRestart` → gold=0、物品清空、`in0=true`、trigger=1。
- **人物 UI/小地图**：截图确认原生英雄面板（狙击手头像/属性/技能格/HP 580/MP 255）、小地图（绿色地形 + 英雄图标）、原生 6 格物品栏、原生金币/商店。
- **饰品**：截图确认模型/肖像 = Ardalan（紫色科幻装甲 + 等离子枪 + 青色光效）。
- 历史：Session 4 的自定义商店/自建金币/自绘 ShopOverlay **已全部删除**（用户要求用原生商店 UI；自建金币与真实金币不一致被用户点名）。
- 随机选卡（regen/burn 等弱卡）+ 不操作移动会较早死（wave 4 左右）——属于选卡/走位差异，不是 bug。

**尚未做**（路线图）：更多主动技能/冲刺、波间奖励/遗物、更多敌人与强化、音效、存档解锁、联机；
隐藏原生击杀信息/右上角 FPS-PING 面板；更细的数值平衡；饰品套装在局内切换。

## 4. 代码地图

| 路径 | 说明 |
| --- | --- |
| `src/vscripts/GameMode.ts` | 主循环：configure/StartGame/onTick/刷怪/Boss/XP/发牌/选卡/死亡/OnRestart/Reload；**setupNativeShop()**（清旧 trigger + `SpawnDOTAShopTriggerRadiusApproximate(0,0,0,12000)`）；**removeAllItems**（重开清槽 0..8） |
| `src/vscripts/roguelike/upgrades.ts` | 12 个升级定义（id/name/desc/maxLevel/rarity/modifier），描述会发给客户端 |
| `src/vscripts/modifiers/rogue_modifiers.ts` | 所有 `@registerModifier`：属性 buff、暴击、吸血、分裂、连锁闪电、灼烧、`modifier_rogue_creep`（怪物缩放）、`modifier_rogue_base`（开局基础 buff） |
| `src/vscripts/addon_game_mode.ts` | 入口：`Activate/Precache` 挂载 + DebugSDK `pcall(require,"mcp_debug")` |
| `src/vscripts/mcp_debug.lua` | MCP DebugSDK（注册 mcp_ping/state/dump/eval/assert/... 控制台命令）；`scripts/copy-debug.js` 会在 build 时复制到 `game/scripts/vscripts/` |
| `src/vscripts/lib/` | 模板自带：`dota_ts_adapter.ts`（registerAbility/registerModifier）、`timers.d.ts/.lua`、`tstl-utils.ts`（@reloadable） |
| `src/common/events.d.ts` | 自定义事件（rogue_offer/rogue_offer_clear/rogue_pick/rogue_restart）与 net table `rogue_hud.state` 的类型（`{wave,kills,heroLevel,alive,boss,gameOver,time}`——无 gold/shopOpen；Session 7 删了 level/xp/xpNeed 换 heroLevel） |
| `src/panorama/hud.ts` | HUD 客户端逻辑（tsc 编到 `content/panorama/scripts/custom_game/hud.js`）：隐藏清单（原生顶栏/击杀信息等隐藏；人物面板/小地图/物品栏/**原生商店/金币/quickbuy** 可见）；顶栏(波次/击杀/时间)/卡牌/结算渲染；`LockCameraOnHero` 每 0.5s 轮询并在 heroIndex 变化时重设 `GameUI.SetCameraTarget` |
| `content/panorama/layout/custom_game/hud.xml` | HUD 布局（顶栏(无金币/无商店按钮)/横幅/OfferOverlay/GameOverOverlay）——商店用原生的，这里没有 ShopOverlay 了 |
| `content/panorama/styles/custom_game/hud.css` | HUD 样式（商店相关样式已删；**hittest 只能写在 XML 属性，不能写 CSS**） |
| `content/panorama/layout/custom_game/custom_ui_manifest.xml` | 自定义 UI 入口（manifest.js + hud.xml） |
| `content/maps/rogue_arena.vmap` | 地图源文件（从官方 `addon_template/maps/template_map.vmap` 克隆；平坦 64×64 瓦片，世界 ±8192，中心 0,0）；**含 `ent_dota_shop`**（origin 0 0 128, shoptype 0, teamnumber 2, model `models/heroes/shopkeeper/shopkeeper.vmdl`，经 `map_add_entity` 加入）。改 vmap 后编译前先关 dota2，否则 vpk 写入失败 |
| `content/materials/overviews/rogue_arena.{tga,txt,vmat}` | 小地图源素材（`dota_minimap_create` 生成；material `ui.vfx` + Texture tga） |
| `game/resource/overviews/rogue_arena.txt` | 小地图定位（pos_x -8192, pos_y 8192, scale 16，对应世界 ±8192） |
| `game/scripts/custom_net_tables.txt` | **必须**（KV3 文本）声明 `rogue_hud`，否则 `SetTableValue` 报错 |
| `game/scripts/npc/npc_heroes_custom.txt` | **Sniper 饰品覆盖（亚达兰封锁舰传说 / Tales of the Ardalan Interdictor）**：同 key `npc_dota_hero_sniper` + `override_hero` + `Creature/AttachWearables`，ItemDef 14971 武器 / 14968 头 / 14970 肩 / 14969 臂 / 14972 背 —— **文件注释必须纯 ASCII（中文注释会让 override 不生效）** |
| `game/scripts/npc/…` | `npc_abilities_custom.txt`（当前为空）；`heroes/meepo.kv` 模板遗留 |
| `game/addoninfo.txt` | 地图登记（`rogue_arena`，MaxPlayers 10）；Default_Keys(B) 已删（原生商店用 F4） |
| `scripts/` | 模板 install/launch/utils（`utils.js` 已优先 `DOTA2_PATH`）+ 新增 `copy-debug.js` |
| `.github/workflows/ci.yml` | 模板 CI（ubuntu npm ci + build） |

## 5. 数值 / 规则（当前版本）

- **英雄**：`npc_dota_hero_sniper`，开局 `FindClearSpaceForUnit(hero, Vector(0,0,0))`；`modifier_rogue_base` = +15 攻击 / +2 护甲 / +3 回血/秒。
- **原生经验/等级**（Session 7 起）：**不再** `SetCustomXPRequiredToReachNextLevel(999999999)` / `SetUseCustomHeroLevels(true)`（之前这两行把原生等级锁死在 1，用户问「英雄打怪怎么没经验、等级一直 1」）。现在击杀给原生 XP；`checkHeroLevelUp()` 每 tick 比 `hero:GetLevel()` 与 `lastHeroLevel`，每升 1 级 `pendingOffers += 1` → `tryOffer()`；升级治疗 10% maxHP；选卡治疗 10% maxHP。自建 level/xp/xpNeeded/gainXp 已删。`StartGame` 不再 `SetAbilityPoints(0)`（原生技能点/技能可用）。
- **重开换新英雄**：`OnRestart` 先 `removeAllItems(oldHero)` → `PlayerResource:ReplaceHeroWith(PLAYER_ID, HERO_NAME, 0, 0)`（新英雄 level 1 / XP 0）→ 旧英雄 `RemoveSelf()` → `this.hero=hero; this.lastHeroLevel=hero.GetLevel()` → FindClearSpaceForUnit(center) / CenterCameraOnUnit / modifier_rogue_base / SetHealth / SetGold(0)。**hero 实体换了，相机锁要重设**：hud.ts `LockCameraOnHero` 每 0.5s 轮询，heroIndex 变了就 `GameUI.SetCameraTarget(heroIndex)`。
- **HUD state**：`rogue_hud.state = {wave,kills,heroLevel,alive,boss,gameOver,time}`；`heroLevel` 只在死亡结算显示「英雄等级」；顶栏自绘只剩 波次/击杀/时间（hud.xml 删 等级 StatBox 与 XpBar/#XpFill/#XpLabel；hud.ts OnState 删 LevelLabel/Xp 相关；CSS 删 XpBar 规则）。fresh-run 判定 `wave===1 && kills===0`。
- **金币**：Dota 原生金币（自建 `GameMode.gold` 已删）。击杀 spawned creeps 由引擎给原生赏金（实测 5 杀 ~184 金，波动），原生商店消费直接从原生金币扣。`hero:GetGold()` 是唯一金币来源。
- **原生商店/装备**（Session 6 最终方案）：
  - 地图 `content/maps/rogue_arena.vmap` 有 `ent_dota_shop`（shoptype 0=HOME, teamnumber 2, origin 0 0 128, model `models/heroes/shopkeeper/shopkeeper.vmdl`）。
  - `GameMode.setupNativeShop()`：先 `Entities.FindAllByClassname("trigger_shop")` 逐个 `RemoveSelf()`，再 `SpawnDOTAShopTriggerRadiusApproximate(Vector(0,0,0), 12000)`；`StartGame` / `OnRestart` 各调用一次 → 服务器/客户端 `IsInRangeOfShop(h,0,false)` 均为 true → 购买直接进背包（不用飞行信使）。
  - 交互：**F4 打开原生商店**；**右键点装备图标 = 直接购买**（左键 = 加入快速购买——之前我以为购买坏了就是误读了这点）；全部 Dota 原生物品 + 原生价格 + 原生 tooltip。**原生商店不暂停**（只有 `offering` 暂停）。
  - `OnRestart`：`removeAllItems(hero)`（槽位 0..8 `RemoveItem`）+ `hero.SetGold(0,false)`；无 ownedItems/shopOpen/gold。
  - 已删除：`src/vscripts/roguelike/shop.ts`、rogue_shop_* 事件与类型、ShopOverlay/商店 CSS、顶栏金币 (`#GoldLabel`) 与 `#ShopButton`、`addoninfo.txt` 的 Default_Keys(B)、`Game.AddCommand("+rogue_toggle_shop")`。
  - 曾试过没用的：`SetStashPurchasingDisabled(false)`、`dota_easybuy 1`、`dota_max_physical_items_purchase_limit 1000`、点「全部拿走」、F5。（`SetUseUniversalShopMode(true)` 在 Session 7 用于「什么都能买」，已生效）
- **饰品**：`npc_heroes_custom.txt` 里**必须用已存在的英雄 key**（`npc_dota_hero_sniper`）+ `"override_hero" "npc_dota_hero_sniper"` + `Creature/AttachWearables`；`GameMode.HERO_NAME` 仍是 `npc_dota_hero_sniper`。当前 **Tales of the Ardalan Interdictor（亚达兰封锁舰传说）**：ItemDef 14971 武器 / 14968 头 / 14970 肩 / 14969 臂 / 14972 背；模型路径 `models/items/sniper/scifi_sniper_test_{gun,head,shoulder,arms,back}/`。**KV 注释必须是纯 ASCII——带中文注释时整个 override 不生效（狙击手悄悄用回旧外观）**。换套装：在 `%TEMP%\sniper_sets.json` 或 items_game 里查目标套装的 ItemDef，改 KV → `addon_build` → 重启游戏（KV 不能热更）。
- **幻影刺客至宝外观（运行时方案，实机验证）**：草稿阶段 `PlayerResource.ReplaceHeroWith` 生成的 PA **不会应用 `npc_heroes_custom.txt` 的任何 override（Model / AttachWearables 都无效）**，所以 PA 外观完全走脚本：`GameMode.applyPaArcanaLook()` 在 `switchHeroForDraft` 选到 PA 和 `reviveHero` 重生时调用——`hero:SetOriginalModel(PA_ARCANA_MODEL)` + `hero:SetModel(PA_ARCANA_MODEL)`（必须同时设 OriginalModel，否则 `RespawnHero` 会回退成 stock PA）、`AddActivityModifier("arcana")`（否则动画序列为空/姿态扭曲）、`SetSequence("arcana_idle")`。官方至宝完整外观 = `pa_arcana.vmdl` 至宝身体（高冠头饰、尖刺肩甲、幽灵羽披、胸口蓝光）+ 专属武器 `pa_arcana_weapons.vmdl`（双弧刃；身体模型不含武器顶点）。**草稿阶段 ReplaceHeroWith 会生成服务器端 `dota_item_wearable` 默认五件（phantom_assassin_weapon/daggers/helmet/shoulders/cape.vmdl），KV override 对它们无效**：`applyPaArcanaLook` 先 `removePaStockWearables()` 删除其中 4 件（weapon/daggers/shoulders/cape），**必须保留 `phantom_assassin_helmet.vmdl`**（它是头/脸网格，删了会无头；Session 63 修复），再 `spawnPaArcanaWeapon()` 生成 `prop_dynamic` 并 `SetParent(hero, "!bonemerge")` 把双刃合并到武器骨骼；同时 `suppressClientsideWearables()` 关掉 `dota_wearables_clientside`/`dota_clientside_wearables` 防玩家 loadout 叠加；并在 0.05/0.3/0.8s 二次清扫晚生成的默认 wearable。`clearPaArcanaLook()` 清理粒子与该 prop。`SpawnEntityFromTableSynchronous` 必须用 `this: void` 声明，否则 TSTL 会多传 nil self（called with 3 arguments - expected 2）。KV 里 PA 的 `AttachWearables` 块已删除（无效）。**粒子（Session 62：A 路线跑通——官方原版至宝刃焰）**：踩过的坑与结论：① 官方粒子**不 `PrecacheResource("particle", path, context)` 就完全不渲染**（`CreateParticle` 返回 id 也无效）；② `SetParticleControlTransform` 的朝向参数必须是 `QAngle`（`GetAttachmentAngles` 返回 Vector 风格，需 `QAngle(a.x,a.y,a.z)`）；③ 官方 `pa_arcana_blade.vpcf` 的 CP4 pre-emission 操作（`C_OP_SetSingleControlPointPosition m_nCP1=4` + `C_OP_SetControlPointOrientation m_nCP=4`）**必须保留原样**：它们把快照基贴到武器上；此前误加 `m_bDisableOperator = true` 会让刀焰整体飘到刀身外的空气里（用户验收指出“火焰在空气中不在刀身上”的根因）。解法：把官方 `phantom_assassin_arcana_elder_smith` 的 `pa_arcana_blade.vpcf`、`pa_arcana_blade_a..g/_null`、`pa_arcana_blade_ambient_a/b.vpcf` 共 12 个文件复制到 `game/particles/pa_arcana_official/`，把 `m_ChildRef` 路径改到 `particles/pa_arcana_official/`（`m_hSnapshot` 仍指官方 VPK 的 `pa_arcana_weapon_a/b.vsnap`），**保留** `pa_arcana_blade.vpcf` 原版 CP4 操作（不要加 `m_bDisableOperator`），用 `resourcecompiler.exe -i <src.vpcf> -game ...\game\dota -nop4` 编译（源同步放 `content\dota_addons\dota_roguelike\particles\pa_arcana_official\`，`.vpcf_c` 输出到仓库 `game\particles\pa_arcana_official\`，`.vpcf_c` 被 gitignore，**必须重启游戏**）。运行时：`Precache` 注册两条 `pa_arcana_blade_ambient_a/b.vpcf`；`spawnOfficialArcanaParticles()` 以 `WORLDORIGIN` 创建，`SetParticleControl(id, 26, Vector(100, 0, 0))` 选 Style 2 火焰（items_game.txt 确认 style 1=40 蓝、style 2=100 火）；由独立 0.03s 定时器（`ensurePaArcanaFlameLoop()`）高频调用 `updatePaArcanaFlames()` → `setOfficialArcanaTransform()`（主 onTick 仅 0.25s，挥刀时火焰会明显滞后甩到空气里；实测 `SetParticleControlEnt` 原生绑 CP0/CP4 会让官方快照火焰完全不显示，必须手动写变换）写 CP0 = `(attach origin, QAngle)`、CP4 = `(Vector(0,0,0), QAngle)`（**CP4 位置必须原点、只转朝向**；写成 attach 位置会双重平移成离体大条带；不要手动设 CP6）。旧自制 4 个火焰粒子（blade/body/embers/spectral）与青色方块已从代码与仓库删除。**全身 ambient（同样官方原版）**：另复制 `pa_arcana_elder_ambient.vpcf` + `_legs_r/l` + `_hand_r/l` + `_ambient_skined` + 4 条 `_trail_rope*` + `_rope_fume`/`_rope_fume_glow`/`_ambient_glowtrail` 共 13 个文件到 `game/particles/pa_arcana_official/`（改 `m_ChildRef` 路径、编译、precache），`spawnOfficialArcanaAmbient()` 用 `CreateParticle(PA_ARCANA_OFFICIAL_AMBIENT, ABSORIGIN_FOLLOW, hero)` 创建并 `SetParticleControl(id, 26, Vector(100,0,0))`，再用 `SetParticleControlEnt(id, cp, hero, ParticleAttachment.POINT_FOLLOW, att, hero.GetAbsOrigin(), true)` 把 CP0/1/2/3 分别绑 `attach_leg_r`/`attach_leg_l`/`attach_hand_r`/`attach_hand_l`；实机可见金色余烬随英雄移动/战斗铺在地面与身周（官方 `pa_arcana_elder_ambient.vpcf` 的 controlPointConfigurations 写明 CP0..3=四肢、CP4=worldorigin、CP5=self、CP6=parent）。KV 里 PA 的 `AttachWearables` 块已删除（无效）。
- **小地图**：用控制台 `dota_minimap_create` 生成（需地图里有 `dota_minimap_boundary` 实体或 Hammer 编译时勾选 "Create minimap on load"）；会生成 `content/materials/overviews/rogue_arena.{tga,txt,vmat}`、`game/materials/overviews/rogue_arena.vmat_c` + `_tga_*.vtex_c`（编译产物，.gitignore 忽略）、`game/resource/overviews/rogue_arena.txt`（pos_x -8192 / pos_y 8192 / scale 16）。日志里 `PrecacheMinimapResources: couldn't load file resource/overviews/rogue_arena.txt` = 还没有小地图。
- **HUD net table** `rogue_hud.state = {wave,kills,heroLevel,alive,boss,gameOver,time}`；事件见 `events.d.ts`（无 rogue_shop_*）。
  原生 UI 开关用 `GameUI.SetDefaultUIEnabled(数值ID, false)`：**仍隐藏** 0,1,2,9,10,18,19,20,21,22,23,25,27,28,29,31；**保留可见** 3（ACTION_PANEL 英雄头像/血蓝/技能）、4（ACTION_MINIMAP 小地图）、5（INVENTORY_PANEL 物品栏）、7（INVENTORY_ITEMS 6 格物品）、**6 INVENTORY_SHOP**、**8 INVENTORY_QUICKBUY**、**11 INVENTORY_GOLD**、**12 SHOP_SUGGESTEDITEMS**、**13 SHOP_COMMONITEMS**（原生商店相关，Session 6 放开）。
- **波次（Session 12 起：清完才进下一波）**：每波配额 `waveQuota = WAVE_QUOTA_BASE(10) + wave*WAVE_QUOTA_PER_WAVE(5)`；`SPAWN_INTERVAL=1s` 每次刷 `1+floor(wave/2)`（`MAX_PER_GROUP=16`，且不超过剩余配额）；`MAX_ALIVE=120`；**只有 `waveSpawned >= waveQuota && enemies.length===0` 才 onWaveCleared → wave+1**（onTick 判断）。不再有 WAVE_DURATION 计时推进/SPAWN_GRACE，也不在波末 clearEnemiesNoReward（用户说“进下一波时怪突然全死”很奇怪 → 现在必须把怪杀光）。`onWaveStart` 设 quota & waveSpawned=0；StartGame / OnRestart 也要设 quota。`BOSS_EVERY=5`。
  - Boss 轮换：`(wave/5) % 3` → 1: `npc_dota_neutral_centaur_khan`；2: `dark_troll_warlord`；0: `polar_furbolg_champion`；模型 `SetModelScale(1.6)`；缩放 stack = `wave + 2`。
- **敌人**：近战 `npc_dota_creep_badguys_melee`；wave≥3 有概率 `npc_dota_creep_badguys_ranged`（r≤58 时）；wave≥6 有 18% `npc_dota_neutral_gnoll_assassin`。
- **`modifier_rogue_creep`（stack=wave，Boss=wave+2）**：血量% = `(stack-1)*8 - 89`；伤害% = `(stack-1)*7 - 65`；**MOVESPEED_BONUS_PERCENTAGE=25**（Session 8 加，让怪贴脸）。（wave1 近战约 60 HP；wave2 16 HP）
- **敌人移动**（Session 9 修）：每 0.5s 对所有敌怪：`dist > unit.Script_GetAttackRange()+30` → `MOVE_TO_POSITION(heroPos)`；否则若 `!unit.IsAttacking()` → `ATTACK_TARGET(hero)`。旧的“只在 dist>650 才补 MOVE 命令”会让到达 650 环的怪丢命令去闲逛（用户反馈“有些怪在巡逻”）。
- **自动攻击**：`GameMode.onTick` 每 0.3s：若 `!hero.IsAttacking() && !hero.IsMoving()`，在 `hero.Script_GetAttackRange()` 内找最近存活敌人发 `ATTACK_TARGET`。**不要再 +150**（Session 8：+150 会让英雄在 700+ 距离把怪点掉，怪永远打不到英雄 → 用户提“怪物不会打我，一直在逛街”）。
- **波次奖励（Session 9 起，替代等级奖励）**：整波怪清光后 `onWaveCleared()` → 每 `UPGRADE_EVERY_WAVES`(1) 波 `offerUpgrade()`（不再清场）。**不再暂停**：没有 `if (this.offering) return`、没有 freezeEnemies/pendingOffers。`offering` 只表示“侧边栏正显示着一组卡”。`offerOpeningDraft()`：开局/重开时的独特三选一（`unique_shrapnel`/`unique_assassinate`/`unique_split`，`unique:true` 不进普通池）；StartGame 里延迟 2.0s 发（客户端订阅 rogue_offer 在 StartGame 之后，立即发会丢）；`openingPending` 期间波次奖励暂不发。
- **旧选卡冻结（已删）**：曾 `offering=true` → onTick return + `modifier_stunned` 600s。现在不再用。
- **UI**：`#OfferOverlay` 是右侧 `.OfferDock`（360 宽竖排，`hittest=true` 仅该面板），不是全屏 overlay。
- **12 个升级（上限 5 级，满级进化）**：
  巨力 +12 攻/级（进化 +30）；迅捷 +20 攻速/级（进化 +40）；疾风 +20 移速/级（进化 +40）；体魄 +120 血/级（进化 +8 回血/秒）；
  再生 +4 回血/级（进化 +5）；铁甲 +3 甲/级（进化 +10 甲 +15% 魔抗）；鹰眼 +80 射程/级（进化 +150）；致命 +8% 暴击/级，200%→满级 300%；
  嗜血 5% 吸血/级（满级再 +5% 且每次攻击回 1% maxHP）；分裂 25% 溅射 250 范围/级（满级 400 范围 +15%）；
  连锁闪电 每 4 次攻击电 2 目标 60+35/级（满级 4 目标 +50%）；灼烧 3 秒 16/秒/级（满级 5 秒 +50%）。

## 6. 工作流程（照着做）

1. 改代码：`src/…`（TS）或 `content/panorama/layout/styles`（XML/CSS）。
2. 编译：`mcp__dota2__addon_build`（= `npm run build`：tsc panorama + tstl vscripts + copy-debug）。
3. 热重载 Lua（仅函数体/数值改动）：`mcp__dota2__dota_reload_scripts {build:false}`；KV/结构/新文件变化 → `mcp__dota2__dota_restart_game {map:"rogue_arena"}`。
   - 实测：Panorama 的 `.xml/.css/.js` 在 tools 模式下**会自动热重载**（控制台出现 `Reload pass 1 / On-demand recompile`），不必重启；KV（`npc_heroes_custom.txt`、`addoninfo.txt`）、地图、新增 Lua 文件/新类结构才需要重启。
4. 首次启动或重启：`mcp__dota2__addon_launch_custom_game {map:"rogue_arena"}`（启动参数已含 `-disable_stall_monitor`），等待 40–90s，`dota_status` 应显示 `debugSdk: attached`、`state: 10`。
   - 加载期间可以把窗口最小化（`dota_window {action:"minimize"}`）减少打扰；游戏照样加载，偶发 `dota_status` 里 `debugSdk: not detected`（mcp_state 在最小化时可能不回），用 `dota_lua_eval` 能通就说明没问题。
5. 调试（DebugSDK 已附加）：
   - `dota_debug_dump {section:"state"}` 看 gameTime/state/玩家。
   - `dota_lua_eval` **片段要短**（太长会被引擎丢弃，日志 `Command too long... ignoring!`）。常用：
     - 看状态：`local a=GameRules.Addon local h=a.hero return {off=a.offering,l=a.level,k=a.kills,w=a.wave,hp=h:GetHealth(),ng=h:GetGold(),go=a.gameOver,t=a.runTime,n=#a.enemies,b=a.bossActive,xp=a.xp,p=a.pendingOffers,in0=h:IsInRangeOfShop(0,true)}`
     - 自动选卡（测试用）：`local a=GameRules.Addon if a.offering then a:OnPick(a.offeredIds[1]) return 'pick:'..a.offeredIds[1] end return 'none'`
     - **原生商店验证**：`F4` 打开（dota_key.ps1 0x73）→ 右键点「铁树枝干」（client ≈(1597,184)，dota_rclick.ps1）→ `local h=GameRules.Addon.hero local i=h:GetItemInSlot(0) return {ng=h:GetGold(), item=i and i:GetName(), n=h:GetNumItemsInInventory()}`；期望 gold −55、`item_branches`。左键只会进 quickbuy（正常）。
     - 测试时防选卡挡点击：`local a=GameRules.Addon while a.offering do a:OnPick(a.offeredIds[1]) end a.pendingOffers=0 a.gainXp=function() end a.xp=0 a.spawnGroup=function() end a:clearEnemiesNoReward()`（内存中的 monkey-patch，重启即消）。
     - 直接重开：`GameRules.Addon:OnRestart()`；`in0` 应在下一 tick 仍为 true（setupNativeShop 已移除旧 trigger 再建）。
     - 注意 Lua 用冒号：`GameRules:State_Get()`（不是 `GameRules.State_Get()`）。
   - 日志：`dota_read_console_log {grep:"roguelike"}`（服务端 `print` 以 `[roguelike]` 前缀出现）；控制台缓冲会被后续日志冲掉，重要日志尽快看或看完整尾部。
   - 截图：`dota_screenshot {method:"window"}`（真屏幕像素）；偶发 `Maximum call stack size exceeded` 时改用 PowerShell `CopyFromScreen` 截窗口区域（窗口 rect 一般 `(959,435)` 大小 `1922x1256`）存 PNG 再用 read_image 看。**注意本机 DPI=150%：PowerShell 进程必须 `SetProcessDPIAware()`，否则窗口坐标/尺寸是虚拟化的（1281x837 而非 1922x1256）**（2026-12-19 踩到）。
6. 提交：`git add -A; git commit -m "..."; git push`（remote `origin` = <https://github.com/ylzf0000/Dota2_Roguelike.git>，main 已绑定；凭据在 Windows 凭据管理器）。
   - **网络提示（2026-12-18 实测）**：本机直连 `github.com:443` 不通（Connect Timeout）；用本地代理端口 7897 可以：
     `git -c http.proxy=http://127.0.0.1:7897 push`（`ls-remote` 同理）。`api.github.com` 走 Node fetch（`NODE_TLS_REJECT_UNAUTHORIZED=0`）可用。若代理没开就换端口/让用户开代理。
   - 每次大改动后更新 `STATUS.md`（必要时本文件）。

### 无头 / 后台运行（用户要干别的事时）
- **Dota 2 没有可用的无头模式**跑自定义游戏界面：`-tools` 客户端必须渲染；`jpeg` / `screenshot` 控制台命令在本机不产出文件（即使窗口可见）；`PrintWindow`（MCP 的 `method:"print"`）抓到的是黑屏（GPU 视口不重绘）；只剩 `CopyFromScreen` 需要窗口真的在最上面。
- **推荐流程**：平时 `dota_window {action:"minimize"}`，所有逻辑验证用服务器端 `dota_lua_eval` / 控制台（最小化也能跑，`Timers` 照走，但 `onTick` 在暂停时会冻结… 注意：窗口最小化时游戏仍在运行，状态会随时间变化！）。
- 需要**截图/真实点击/按键**时：用 `$env:TEMP\dota_shot.ps1`（或 `dota_key.ps1` / `dota_click_test.ps1`，2026-12-19 写在临时目录，重启丢失需重写）：`SetProcessDPIAware()` → 找 pid 下 class `SDL_app`、title 含 `Dota 2` 的窗口 → `ShowWindow(9)` + `SetWindowPos(HWND_TOPMOST, 638,92,1922,1256)`（位置可改，确保整窗在 2560x1440 内；原 `(959,435)` 会超出屏幕底部）→ `AttachThreadInput` + `BringWindowToTop`/`SetForegroundWindow`/`SwitchToThisWindow` + 模拟一次 Alt 键以绕过前台锁 → `Start-Sleep` → `CopyFromScreen` 存 PNG → `ShowWindow(6)` 立刻最小化。每次只占用约 2 秒。
- 客户端坐标：窗口 `1922x1256` 在 `(638,92)` 时，client `1900x1200` 原点 = 窗口 `(11,45)` 偏移 → 屏幕 `(649,137)`；物理像素 = client 坐标 + 该偏移（CSS px ≈ client px）。旧基准 `(959,435)` → client 原点 `(970,480)`。
- 真实按键测试：原生商店用 **F4**（`dota_key.ps1 -Vk 0x73` 开/关；`0x74`=F5。Default_Keys(B) 与自定义商店命令已在 Session 6 删除）。
- 卡牌坐标（1922 窗口，client 1900x1200）：三选一 中卡 `nx=0.5, ny=0.52`、左卡 `nx≈0.331`、右卡 `nx≈0.669`；死亡面板"再来一局" `nx=0.5, ny≈0.562`；原生商店的「铁树枝干」图标 client ≈ (1597,184)（右键买）。点击前先截图确认商店是否真的开着（我们曾多次点到草地/关着的商店）。

## 7. 踩坑记录（重要）

- **Stall Detected**：首次加载地图慢时引擎 watch dog 弹隐藏模态框卡住客户端渲染线程（服务器仍在跑 → 游戏时间在走但窗口隐藏/截图黑/`jpeg` 无输出）。`dota_dismiss_dialog` 无效。已用 `-disable_stall_monitor` 解决（MCP 的 launch.ts 已加）。
- **Panorama 解析错误弹窗**：CSS 里写了 `hittest: true` 会导致 "Error parsing layout and style files / Invalid property name: hittest"。**hittest 只能作为 XML 属性**（`<Panel hittest="true">`），不在 CSS 里写；CSS 里用 `flow-children`、`fill-parent-flow` 等。弹窗可能挡住/影响 UIRoot，看到它要修 CSS 然后等热重载或重启。
- **自定义英雄 key 不被识别**：`SetCustomGameForceHero("npc_dota_hero_sniper_rogue")` 报 `Unrecognized custom hero name`（`npc_heroes_custom.txt` 里新增 key + override_hero 在当前版本不被英雄列表接受）。**正确做法**：KV 里用已有的 `npc_dota_hero_sniper` 作为 key 并写 `"override_hero" "npc_dota_hero_sniper"`；`GameMode.HERO_NAME` 保持 `npc_dota_hero_sniper`。
- **英雄饰品 AttachWearables**：同-key override 里加 `"Creature" { "AttachWearables" { "0" { "ItemDef" "14971" } ... } }`；KV 注释不能有中文/非 ASCII（中文注释时 `kv_validate` 仍 OK，但进游戏 override 不生效）。
  - **混穿（Session 7 未解决）**：玩家账号自己装备的饰品也会套上（如 Muh Keen Gun），和 KV 的亚达兰混穿——用户反馈「还是我原本的饰品」。`"DisableWearables" "1"` → 玩家饰品没了但 `AttachWearables` 也不显示（裸默认模型）→ 已撤回；`dota_clientside_wearables 0` 无效；当前版本 hero 没有 `dota_item_wearable` 子实体（`GetChildren`/`FirstMoveChild` 只有技能/天赋）→ 老 CosmeticLib 不适用。待查。
- **原生商店踩坑**：①这个 Dota 版本里**左键点商品=加入快速购买，右键点商品=直接购买**（别再以为“购买坏了”）；②光有 `ent_dota_shop` 不够，还要 `trigger_shop`：flat 模板地图没有它，用 `SpawnDOTAShopTriggerRadiusApproximate(Vector(0,0,0), 12000)`（每次开局/重开都建，并先 `RemoveSelf` 旧 trigger）；客户端 `Entities.IsInRangeOfShop(heroIndex,0,false)` 可用来确认；③运行时 `CreateEntityByName("ent_dota_shop")` 会因未 precache 模型断言崩溃（若必须要在运行时 spawn 模型，先 `PrecacheResource("model","models/heroes/shopkeeper/shopkeeper.vmdl",ctx)`，且 hp 要 SetHealth 才活着）——用地图 vmap 里的实体更可靠；④改 vmap 后先杀 dota2 再 `map_compile`（否则 vpk 写失败）；⑤商店开着时打开升级选卡（`offering`）会关掉原生商店面板——测试点击前先确认商店真的还开着（截图）；⑥测完 `OnRestart` 之后 `trigger_shop` 会积累 → 已在 setupNativeShop 里清旧 trigger。
- **小地图空白**：模板地图没有 `resource/overviews/rogue_arena.txt`（日志 `PrecacheMinimapResources: couldn't load file resource/overviews/rogue_arena.txt`，小地图是白/黑块）。在运行的游戏里执行控制台 `dota_minimap_create` 会用当前地图生成 `materials/overviews/rogue_arena.*` 与 `resource/overviews/rogue_arena.txt`；重载地图后小地图显示绿色地形 + 英雄图标。生成的 `content/...` 源素材与 `game/resource/overviews/rogue_arena.txt` 要入库；`*.vtex_c`/`*.vmat_c` 被 .gitignore 忽略（本机已编译好，新克隆需 `addon_compile_content`）。
- **视野限制**：`ExecuteOrderFromTable` 的 `ATTACK_TARGET` 在目标超出我方视野时被拒（`Target can't be seen by the unit's team.`），改用 `MOVE_TO_POSITION`。
- **tstl + require**：`declare function require(module: string)` 会被编成 `require(nil, "...")` → 必须 `declare function require(this: void, module: string): unknown;` + `pcall(require, "mcp_debug")`。若再次 `addon_attach_debug_sdk`，检查这两行没被写坏。
- **net table 声明**：`game/scripts/custom_net_tables.txt`（KV3 文本），否则 `Unknown custom nettable`。
- **modifier 注册**：`GameMode.ts` 顶部需 `import "./modifiers/rogue_modifiers";`（side-effect）才会 `registerModifier`/`LinkLuaModifier`。`script_reload` 后若 `AddNewModifier` 立刻返回 nil，等一帧/重试（注册可能有帧延迟）。
- **脚本重载**：`GameRules.Addon` 实例状态在 `script_reload` 后保留；新字段要防 nil（用 `?? 0` 或重启游戏）。
- **`CreateItem` 类型签名**：`CreateItem(itemName, owner: CDOTAPlayerController|nil, purchaser: CDOTA_BaseNPC_Hero|nil)`；给英雄加装备用 `CreateItem(def.item, undefined, hero)` + `hero:AddItem(item)`（tstl 里传 hero 当 owner 会 TS 报错）。
- **商店/物品栏**：`hero:GetNumItemsInInventory()`、`GetItemInSlot(0..8)`、`RemoveItem(item)` 可用；移除装备要遍历槽位 0..8。`hero:GetMoveSpeed()` 不存在（别在 `mcp_eval` 里用）。
- **find-steam-app** 会选错 C 盘残缺安装：`scripts/utils.js` 已优先 `DOTA2_PATH`。
- **`mcp_eval` 命令长**会被引擎丢弃；拆短。
- **`jpeg`/游戏内截图**：控制台 `jpeg` 与 `screenshot` 在本机都不写文件；`dota_screenshot {method:"window"}` 在 DSH GUI 全屏在前时可能拍到 GUI；`PrintWindow` 是黑屏。用上面 §6 的 DPI-aware PowerShell + CopyFromScreen（约 2 秒）。
- **Dota 工具缓存** `game/tools_thumbnail_cache.sqlite3*` 已在 `.gitignore` 忽略。
- **`game/` 是 junction，`content/` 不是（Session 64 实测）**：`game/` 的改动直接落到实机 addon；`content/` 是仓库内副本，改 `hud.xml/css` 或重新编译 `hud.js` 后必须手动复制到真实 addon `content\dota_addons\dota_roguelike\` 并重启游戏。`game/scripts/vscripts/**.lua` 与 `content/panorama/scripts/custom_game/**.js` 是编译产物已忽略；`content/maps/rogue_arena.vmap`、addoninfo、npc、hud xml/css 等源文件入库。
- **CI**：`.github/workflows/ci.yml` 用 Node 18 `npm ci --ignore-scripts` + `npm run build`（在 ubuntu 上 `game/` 是普通目录，copy-debug 会拷 mcp_debug.lua）。

## 8. 下一步建议（按优先级，可和用户商量）

1. 让用户自己玩几把（置前窗口即可），按手感反馈调平衡：前期刷怪节奏、Boss 强度、Sniper 攻速（现在用原生商店与原生金币，经济由 Dota 赏金决定）。
2. 内容：主动技能/冲刺（右键或 Q 触发）、遗物构筑、更多敌人类型（远程/飞行/自爆）、更多强化与进化。
3. 表现：隐藏原生击杀信息与右上角 FPS/PING 面板、血条/受击反馈、音效、粒子、受击数字；饰品套装做局内切换或可选列表（需 `ReplaceHeroWith` 或换 KV 重启）。
4. 系统：存档/解锁（`scaffold_save_codes` 可用）、难度选择、无尽模式排行榜。
5. 工程：git 提交习惯、README/STATUS/AGENTS 保持更新、MCP 修补记录。

## 9. Session 13 增量（2026-12-19）
- 独特强化数值：abilityScaledValue(hero, abilityName, key)（已学→该等级特殊值；未学→1级值×0.5）。散弹用 sniper_shrapnel 的 shrapnel_damage+radius；暗杀用 sniper_assassinate 的 damage。
- 已选强化悬停：DOTAShowTextTooltip / DOTAHideTextTooltip（row onmouseover/onmouseout），state.upgrades 带 desc。
- 暗杀 VFX：line+sparks 之外加了 chain_lightning 线 + sniper_base_attack_explosion。


## 10. Session 14 增量（2026-12-19）
- 追逐：远距离怪用 unit:SetForceAttackTarget(hero)（中性怪 AI 会覆盖 MOVE 命令导致巡逻）。
- 暗杀音效：EmitSoundOn('Ability.Assassinate', parent) + EmitSoundOn('Hero_Sniper.AssassinateDamage', target)。
- 分裂箭：命中后 pcall 重放其它 modifier_rogue_* 的 OnAttackLanded（TSTL 只有不加 cast 的 pcall(fn,m,evt) 编译正确；reload 后旧 modifier 实例要重挂）。


## 11. Session 15 增量（2026-12-19）
- pendingOffers 队列（强化不再被顶掉）；hud 用 signature 缓存避免重复重建（修悬停闪烁）。
- 左上角 QuickRestartButton 重开按钮（右上角被原生 FPS 浮层吃点击）。
- OnRestart → resetHeroAbilities：全部 SetLevel(0)（跳过 sniper_keen_scope）+ SetAbilityPoints(1)。
- UpgradeDef.icon（s2r 图标）→ 已选强化行与 offer 卡显示图标。
- 31 = AGHANIMS_STATUS 取消隐藏（A杖/魔晶 UI 可见）。


- **【Session 25 关键坑】游廊(非 tools)的 Lua 没有 debug 库**：TSTL sourceMapTraceback 生成的 debug.getinfo 会让 addon_game_mode.lua 直接报 attempt to index global 'debug' 而整个不加载（tools 模式有 debug，所以 tools 测试正常！）。已设 tsconfig tstl.sourceMapTraceback=false + src/vscripts/safe_debug.ts 最小替身（getinfo 'S' 返回 source=modifiers/rogue_modifiers.lua 供 getFileScope 用）。改 Panorama 后记得 addon_compile_content；上传对话框若报错误代码2，检查预览图片是否为空（要重新选 preview.png）。


## Session 49 交接（重要）
- **用户要求：未经许可不得上传工坊**（此前擅自发布被批评）。本地试玩：关 Dota → 双击仓库根 `play_local.bat`。
- 最新未发布状态详见 STATUS.md Session 37–49；工坊上次上传是 session 36（shops.txt 版）。
- 待验证：ability_rogue_bolt 隐藏技能追踪弹、分裂箭 PerformAttack 攻击特效（未测）；属性面板刷新已在 Session 63 用 `CalculateStatBonus(true)` 修复（原生不展示的暴击/吸血/溅射/连锁/灼烧/射程仍看「已选强化」）。

## Session 50 —— 福佑大乱斗研读 + P0–P2 实现（最新；已获用户授权上传工坊 3858675797）
- 研读报告：[docs/studies/bless-aram-1983429858.md](docs/studies/bless-aram-1983429858.md)。参考全量目录 `C:\Users\84978\.dota2-workshop-mcp\reflib\items\1983429858\full\`（968 文本；793 Lua 中 468 加密、325 明文）。速记：736 福佑、405 占位符、147 bless modifier、22 通用模板、22 随机事件、36 符文。
- **规则/数值权威**：[docs/rules.md](docs/rules.md) + `src/vscripts/roguelike/upgrade_values.ts`（数值唯一来源；`upgrades.ts` 的 `descTemplate` 用 `{占位符}` + tags）。**不要**再往 desc 里写死数字。
- **当前强化** 21 个 = 17 常规 + 3 独特 + 范围处决；新增 `focus`（连击叠层）、`last_stand`（<40% 血条件）、`hunter_quest`（30 杀任务）、`proc_mastery`（触发类 +20%/级）、`crit_convert`（暴击率转暴伤）。稀有度权重 5/3/2（`draft.ts`）；每局 1 次免费重抽（`getRerollCost` 之后 100 金；仅 upgrade/boss 草稿）；10 条每局词条（`run_events.ts`，`modifier_rogue_omen`）。
- **攻击上下文** `roguelike/attack_context.ts`：`runSplitArrow` 包住唯一的一次 fake `PerformAttack`；`isSplitArrow()` 防递归分裂/让「普通攻击」类跳过；`attackDamageFor(event.damage)` 让吸血/溅射/连击按真实箭伤；已删除旧的「PerformAttack + 手动 ApplyDamage + 手动 replay OnAttackLanded」中的 replay（原会双触发）。暴击在 split 上下文返回 0 不重掷。
- **同步**：`rogue_client_ready` 握手代替 2s 重发；`rogue_hud.state` 是小表（含 omenName/omenDesc），`rogue_hud.build` 单独表只在变化时写；HUD `OnBuild` 用 signature 缓存。重抽/选择是事件 `rogue_reroll` / `rogue_pick`；飘字 `rogue_popup`；图鉴 `rogue_codex`。
- **新文件**：`roguelike/{upgrade_values,draft,rng,run_events,attack_context}.ts`；`tests/{tsconfig.json,upgrades.test.cjs}`（`npm test` 9/9，已加 CI）；`docs/rules.md`。`doc/studies` 报告。
- **验证**：build OK；实机截图验过 tags/重抽按钮/规则/图鉴/飘字；eval 验过 last_stand、focus 层数、crit_convert 3.8、hunter_quest 400→505、proc_mastery 100→120。seed 用 `GetSystemTimeMS()`。
- **踩坑**：last_stand 的 stat 回调在 attach 瞬间可能拿到 `GetParent()` 非 nil 但无 `IsAlive` 方法 → `isLow()` 有存在性 guard；HUD 原来的 `if (wave===1&&kills===0) HideOffer()` 会误杀 0.5s 开的 opening 草稿 → 已删，offer 生命周期归 server；`mcp_eval` 仍要短（>约 700 字符会被丢）。
- **20:10 已上传**（用户下令后）：Workshop Manager → Re-Upload；UIA set 标题（去掉 v2）/描述/changelog → 预览文件按钮选 `docs/workshop/preview.png`（必须重选）→ 提交 → 成功窗「物品已成功更新至 Steam 创意工坊！」。`publish_data.txt` + Steam API 均确认 title 新、time 20:10:45、公开。addoninfo version 1.0.3。**以后仍要先问用户才能上传**。

## Session 51（暗杀光点根因修复）
- 根因：暗杀那批粒子（line/line_b/line_c/light/glow/startpoint*/rings）读 CP3/CP9，不是 CP0/CP1，我们只设了 0/1 → 全部塌到默认点 = 亮光点；endpoint 是黄色 flare 也像光点。
- 20:25 已随 1.0.4 上传（Workshop Manager Re-Upload，changelog 记此次修复）。
- 修：`fxAssassinateBeam` 只保留 CP1 的 `sniper_assassinate_impact_sparks` + `sniper_assassinate_impact_blood`（SetParticleControl 1=toPt, WORLDORIGIN）并 0.45s 销毁；u_assassinate 里重复的整套 VFX block 删除，统一调 fxAssassinateBeam；Precache 删旧粒子；追踪弹/sound/ScreenShake 保留。**不要**再手动 CreateParticle 那些需要 CP3/CP9 的暗杀粒子。

## Session 52（2026-12-20，更换封面）
- docs/workshop/preview.png 已换成用户提供的新插画（1598x900，无文字主视觉）；已通过 Workshop Manager Re-Upload 更新 3858675797（publish_data 14:22:38，addonversion 1.0.5）；changelog=「更新封面…」。标题/描述未动。上传封面同样要重新选 preview.png。

## Session 53 增量（2026-12-21）—— 英雄精英敌人 / 扩展装备库 / 新地图地形

### 敌人多样性（`src/vscripts/gamemode.ts`）
- `HERO_ELITES`：18 个 Dota 英雄（斯温/水晶室女/巫妖/小小/龙骑士/裂魂人/混沌骑士/撼地者/食人魔魔法师/半人马战行者/冥魂大帝/潮汐猎人/军团指挥官/末日使者/原始野兽/不朽尸王/齐天大圣/哈斯卡），字段 `{hero,name,skill:'nova'|'pull'|'summon',minWave 2..10,scale 1.6..2.0,power 5..7}`。
- 每波精英数（`onWaveStart`）：`wave>=2` → `heroElitesPending = min(4, 1 + floor((wave-2)/4))`；Boss 波：wave<10 为 0，wave>=10 为 1。它们在该波最前面的刷怪脉冲生成（`spawnHeroElite()`：`CreateUnitByName` + `SetTeam(BADGUYS)` + `SetModelScale` + `scaleCreep(wave+power)`），并**占用波次配额**（`waveSpawned += 1`）。
- `EXTRA_CREEPS`：13 种中立怪（kobold→satyr_soulstealer→centaur_outrunner→wildkin→mud_golem→furbolg→ogre_mauler→dark_troll→harpy_storm→satyr_hellcaller→big_thunder_lizard→granite_golem→black_dragon，`minWave 1..16`）。`pickUnitType()` 保留原 badguys melee/ranged/gnoll 规则，再按 `chance = min(50, 14 + (wave-1)*4)` 从已解锁池按 weight 抽。
- Boss：`HERO_BOSSES` 6 个（斧王/莉娜/帕吉/影魔/卓尔游侠/虚空假面），`BOSS_SCALE 1.9`，`scaleCreep(wave + BOSS_EXTRA_STACKS(8))`，每 5 波轮换。
- **`modifier_rogue_creep` 缩放坑（已修）**：`SetStackCount` 不会刷新百分比回调。非英雄在其 `OnCreated` 延迟里直接 `SetBaseMaxHealth/SetBaseDamage*`；英雄（elite/boss）必须 `unit.CalculateStatBonus(true)` 后再 `SetHealth(max)`，否则永远停在 stack-0 值（脆得像纸）。
- 非 Boss 波有带 `bossSkill` 的 hero elite 时也走 Boss 技能循环（`hasSkillCaster`）。
- `spawnPoint()` 对半径做**径向钳制** `SPAWN_RADIUS_MAX = 4500`（外圈是抬高崖壁，只钳 x/y 会刷到崖上卡死）。

### 地图地形（`content/maps/rogue_arena.vmap`）
- 两阶悬崖外圈、4 个对角水池、中心环形水带 + 铺石广场 + 环路 + 对角路、82 个装饰 prop（古柱/雕像/火盆等）。改 vmap 前必须先关 dota2 再 `map_compile`。

### 扩展装备库（HUD 面板；F4 原生商店保持原版）
- **为什么不用原生商店**：`sideshop1/sideshop2` 是边路商店，F4 商品页不显示；把 173 件塞进 `secretshop` 会被固定高度的面板直接裁剪且滚轮不滚动。结论：原生商店只卖原版物品（`game/scripts/shops.txt` 已恢复原版 + consumables 里 3 个药水 `item_rogue_potion_str/agi/int`），**不要再往 shops.txt 塞扩展物品**。
- 157 件扩展装备（neutral 120 / event 32 / custom 5）数据在 `src/vscripts/roguelike/extra_shop_data.ts`（`EXTRA_SHOP_ITEMS: {id,cost,cat,icon}[]`；icon = `panorama/images/items/<icon>_png.vtex` 短名）。改列表/价格后运行 `npm run gen:shop`（`scripts/gen-shop-overrides.mjs`）重生成 `game/scripts/npc/items/rogue_shop_overrides.txt`（152 件 `ItemCost` + `ItemPurchasable 1` + `ItemSellable 1` + **`ItemIsNeutralActiveDrop 0` 和 `ItemIsNeutralPassiveDrop 0` 都要写**——只清前者时，官方 `ItemIsNeutralPassiveDrop 1` 的 8 件老中立（骑士剑/吸血鬼獠牙/贤者石/永恒遗物/学徒之礼/极/巨神残铁/维齐尔之眼）会被 `AddItem` 塞进中立物品槽 17，HUD 看不到但被动生效）。`onExtraBuy` 有保险：`AddItem` 后 `item.GetItemSlot() > 8` → 移除 + 退款 + 提示。旧 scratch `gen_shop.mjs` 已废弃。
- KV：`npc_items_custom.txt` 顶部 `#base "items/rogue_shop_overrides.txt"` + `#base "items/rogue_custom_items.txt"`。自创 5 件 `item_rogue_living_seed / flame_cloak / giant_ring / mjolnir_true / bless_box`（ID 921101–921105，ScriptFile `items/rogue_custom_items.lua` ← `src/vscripts/items/rogue_custom_items.ts`）；中文名/描述在 `game/resource/addon_schinese.txt`、英文在 `addon_english.txt`（`DOTA_Tooltip_Ability_item_rogue_*`）。
- 事件：HUD→server `rogue_extra_buy {id}`；server→HUD `rogue_extra_result {ok,text}`（在面板 `#ExtraShopMsg` 显示绿/红提示：购买成功 / 金币不足 / 背包已满 / 该装备无法购买。**别只用 HUD 横幅 toast——面板打开时横幅被面板盖住**）。Net table：`rogue_hud.extrashop {count, items}`（StartGame / onClientReady / Reload 发）；`rogue_hud.state.gold` 同步原生金币。
- server `onExtraBuy(id)`：started/!gameOver/hero alive → 查 def → `gold < cost` 拒 → 槽位 0..8 找空位（满则拒）→ `CreateItem(id, undefined, hero)` + `hero.AddItem` → `hero.SetGold(gold-cost, false)` → 结果事件 + `publishState()`。
- HUD：左上按钮 `#ExtraShopButton`（重开/规则/图鉴/装备库；`ExtraShopButton{margin-left:288px}`）；`#ExtraShopOverlay`（`InfoOverlay Hidden`，`hittest="true"`）内含 3 页签 `OnExtraShopTab('neutral'|'event'|'custom')`、`#ExtraShopGold`、`#ExtraShopGrid`（`.ExtraShopRow` 12 列；`.ExtraShopCard` 含 `.ExtraShopIcon` + `.ExtraShopPrice`，买不起加 `CantAfford` 降透明度）、`#ExtraShopMsg`、关闭按钮。悬停 `$.DispatchEvent("DOTAShowAbilityTooltip", card, itemId)` / `DOTAHideAbilityTooltip`；点击 `BuyExtraItem`（250ms 防连点）发事件；网格 `overflow: clip scroll` 实测滚轮可用。
- **hittest 必须写在 XML 属性上**（`<Button ... hittest="true">`），CSS 里不能写；自定义按钮不写 hittest 点不到（RulesButton/CodexButton/ExtraShopButton 都已补）。
- 卡片 CSS 必须 `flow-children: down`，否则价格会叠在图标上。
- 已删 `game/resource/localization/` 目录（旧本地化副本）；本地化只在 `game/resource/addon_schinese.txt` / `addon_english.txt`。

### 工具经验（Session 53）
- 截图 `ui_click.ps1` / `dota_shot.ps1` 的 PNG 含标题栏：**屏幕坐标 = PNG 坐标 + (638,122)**。装备库按钮 PNG≈(377,130)；页签 PNG y≈228，x：中立 479 / 活动 697 / 自创 915；网格第一张卡 PNG≈(414,314)，每列 +84px、每行 +100px。
- `mcp_call.mjs dota_reload_scripts '{"build":false}'`（PowerShell 单引号里直接写 JSON，别写 `\"`）。`dota_reload_scripts` 会触发 `Reload()` → 重启本局（实例上的 monkey-patch 可能保留，重置要重启游戏）。
- `vcon_eval.mjs` 里的 Lua 不支持 `+=`；eval 片段保持短、单行。

## Session 55 增量（地图边界）
- `content/maps/rogue_arena.vmap` 外圈新增 96 块 `props_rock/riveredge_rock_wall00Xa` 巨岩（R=6500，scale 1.5–1.85，弧距 425）围成一圈；重生成用 scratch `gen_rock_ring.mjs`（先关 dota2 → 还原备份/删除旧实体 → `map_add_entity` 批量 → `map_compile {"name":"rogue_arena"}`）。
- 岩壁无寻路碰撞：`gamemode.ts` 的 `ARENA_BOUND_RADIUS = 5850` + `clampHeroToArena()`（onTick 径向拉回 + STOP）把英雄挡在岩壁内侧；别去掉。

## Session 56 增量（缩图 + Brodota 研究；**用户可能在玩游戏，先看这条**）
- **工作约定**：用户会自己用 `play_local.bat`（`-tools` 模式）玩游戏。**用户说在玩游戏/未明确说停时，不要启动/attach 游戏，也不要跑 `npm run build`、`map_compile`、`addon_compile_content`**（会写 `game/` 触发热重载或锁 vpk）；只改 `src/`、`content/` 源文件与文档、git。等用户说"不玩了/可以编译"再统一编译+实机验证。
- **Brodota 研究笔记**：`docs/studies/brodota-2062735018.md` + `docs/studies/img/brodota-arenas.png`（本地订阅 VPK `D:\SteamLibrary\steamapps\workshop\content\570\2062735018\2062735018.vpk` 解包，Lua 加密）。8 张战斗竞技场宽 2021–5648，封闭小碗、中心留空、对称边缘装饰、大色块地面；20 波 × 79 档难度；W10 迷你 Boss、W20 总 Boss；424 道具/72 技能/大量属性与升级链。
- **当前地图已缩成小碗（Session 56）**：`content/maps/rogue_arena.vmap` 基于 `4235437^` 重建：h2 9.1→20 / h3 12.8→21 瓦片；水池 C∓4.5 瓦片 r1.35；护城河 2.7–3.05；广场 2.35；环路 3.5–4.25；十字路 ±8.2；54 props + **48 块** `riveredge_rock_wall*`（R=2225，scale 0.98–1.22，seed 20261223）+ 保留 pre-S53 的 8 根 solid 石柱（r=1000）。生成脚本在 S56 scratch：`edit_map_small.mjs` / `gen_props_small.mjs` / `gen_rock_ring_small.mjs`；旧版备份 `rogue_arena.s55.bak.vmap`（96 岩壁 R=6500，= commit c31a692）。
- **常量**：`SPAWN_RADIUS_MAX = 1600`、`ARENA_BOUND_RADIUS = 2000`（`clampHeroToArena` 不变）。实测钳制停在 r=1999。
- **小地图**：旧 tga 实际是纯草纹理；`gen_overview_small.mjs` 程序化重绘 512² 俯视图，`game/resource/overviews/rogue_arena.txt` → `pos_x -3000 pos_y 3000 scale 11.7188`；`content/materials/overviews/rogue_arena.tga` 为新图，`addon_compile_content` 已编译。**游戏内显示未目视确认**。
- **待修（下次用户停玩后）**：场内 props 偏多（删 6 外圈残柱+4 池边残柱）；水池方块浅蓝 tile 观感；缩图后节奏/数值实测。Brodota 可借鉴玩法清单见研究笔记 §6。

## Session 57 增量（波次表 + 敌人技能化；仅源码，待用户停玩后编译验证）
- **规则**：修改了刷新逻辑 —— 旧的「每 SPAWN_INTERVAL 秒 spawnGroup/pickUnitType/quotaForWave」已全部删除；波次由 `src/vscripts/roguelike/wave_table.ts` 数据驱动（1–20 波显式批次，每批 `{at,unit,count,hpPct?,dmgPct?,gold?,arch?,stackDelta?}`，总量 = `10+5×波次`；21+ 无尽生成）。`docs/rules.md` 有完整「波次、Boss 与敌人原型」一节。改表只改 `wave_table.ts` 并跑 `npm test`（`tests/wave_table.test.cjs` 会校验总量、时间排序、单位合法、Boss 档位、omen 缩放、无尽确定性）。
- **Boss 档位**：`bossTierFor(wave)` → 5 的倍数：`normal`；10 的倍数：`mini`（scale 2.1 / +12 stacks / +150 金）；20 的倍数：`final`（scale 2.35 / +18 stacks / +300 金 / 2 次 Boss 草稿）；`bossName` 带 `【小Boss】/【总Boss】`。
- **敌人原型**：`EnemyInfo.arch`；`defaultArchetype(unit)`：gnoll/centaur→dasher（3.4s 瞬移 330）、kobold→exploder（260 内点 0.9s 引信自爆，自爆无击杀/金币）、harpy→flyer（基础移速 ×1.3）、远程批 `arch:"turret"`（站桩，3.6s 一次 1.2s 预警 + 240 范围爆炸）。逻辑集中在 `GameMode.tickEnemyArchetypes()`；`chaseElapsed` 循环对 turret/已点引信的 exploder 跳过。
- **modifier_rogue_creep**：`OnCreated(kv)` 接受 `{hpPct, dmgPct}` 额外百分比（叠加在系数缩放上，非英雄乘 BaseMaxHealth/BaseDamage，英雄加到 EXTRA_HEALTH/BASEDAMAGEOUTGOING 回调）；`GameMode.scaleCreep(unit, stack, hpPct=0, dmgPct=0)`。
- **验证**：`npx tsc -p src/vscripts/tsconfig.json --noEmit` OK；`npx tstl --project src/vscripts/tsconfig.json --outDir <TEMP>` OK（验证不写 game/ 的转译）；`npm test` 14/14。**未 `npm run build`、未实机**（用户在玩）→ 停玩后先 build 再实机验证（清单见 STATUS.md Session 57）。
- **Boss / 英雄精英技能化（S57 补充）**：`HERO_BOSSES`/`HERO_ELITES` 每条带 `kit: BossAbilityDef[]`（`{name,label,kind:'target'|'point'|'no_target',level,range,lock?}`，技能表见 `docs/rules.md`）；`castBossSkill()` 每 5s（`BOSS_SKILL_INTERVAL`）按 `EnemyInfo.skillIdx` 轮转，`tryBossAbility()` 用 `ExecuteOrderFromTable` 下 `UnitOrder.CAST_TARGET/CAST_POSITION/CAST_NO_TARGET`（`AbilityIndex = ability.entindex()`），失败才回退 `castLegacySkill()`（旧 nova/pull/summon）；等级 `min(skill.level, ceil(wave/5))`；施法前 `SetForceAttackTarget(undefined)`、`castUntil`（默认 0.9s，引导 1.8–3.2s）内 chase 循环 + `IsChanneling()` 跳过以免打断施法。若实机“有日志无效果”，备用路径是 `unit:CastAbilityOnTarget/OnPosition/NoTarget(ability, -1)`（typings 已有）。

## Session 57 实机验证（2026-12-22，已 build）
- `npm run build` OK + `npm test` 14/14；实机确认 Boss/英雄精英**真的施放原版 Dota 技能**（不只日志）：莉娜 W10 三连（龙破斩/光击阵/神灭斩，L2 且进冷却）、帕吉肉钩把英雄拉开 + 肢解 debuff、影魔 W20 毁灭阴影 debuff + 魂之挽歌、斯温风暴之锤眩晕、巫妖霜冻新星减速、哈斯卡牺牲减速、斧王战斗饥渴都命中生效；原型（dasher/exploder/turret 预警爆炸）与批次 `hpPct`（W12 炮台 40 / 雷霆蜥蜴 20）实测生效；总 Boss 击杀 `pendingBossRewards +2`、+300 金；新小地图截图确认正常。
- **修正**：低波英雄 Boss/精英原本按纯指数缩放太脆（W5 斧王仅 510 HP 放不出技能）→ `gamemode.ts` 加 `heroHpBonusPct` 血量保底（精英 2.2× / 普通 Boss 4.0× / 小 Boss 7.0× 基础血；总 Boss 维持指数）；实测 W5 斧王 3758 HP 并施放 `axe_battle_hunger`。
- 测试技巧：`mcp_eval` 用 `Timers:CreateTimer(...)` 必须冒号；命令要短（>~700 字符会被丢）；复活后站原地会带 `modifier_fountain_invulnerability` 导致 Boss 指向技能报 invulnerable（测试时删掉）；验证 Boss 击杀用 `ApplyDamage({victim=u, attacker=hero, ...})` 不要用 `u:Kill`。
- 详情见 STATUS.md「Session 57 实机验证结果」与 `docs/rules.md`。

## Session 57c（去色块）
- 地图 `cellsTileSet` 全 0（草）+ `verticesWater` 全 0，去掉 S53/S56 的 256u 方块拼布（广场/环路/路/水池/护城河）；保留 heights/岩环/props；minimap 同步重画（`scratch/gen_overview_clean.mjs`）；旧 vmap 备份 `scratch/rogue_arena.blocky.bak.vmap`。**不要再用 setTileset/setWater 在场地画形状**。

## Session 57d（小地图坐标修正）
- Dota overview 按 **1024 宽虚拟画布**换算：worldSpan = 1024 × scale（TGA 实际 512 也一样）。S56/S57c 的 `scale 11.7188` 实际覆盖 ±6000 世界（比例 2×、中心偏到 (0,0) 左上角），所以小地图与真实坐标对不上。
- 修复：`game/resource/overviews/rogue_arena.txt` → `pos_x -3000 / pos_y 3000 / scale 5.8594`（6000/1024）；`scratch/gen_overview_clean.mjs` 同步用 `(HALF*2)/1024`。重启地图后实测：hero (0,0) 在岩环正中，±1500u 四向位移各约 ±72.3 屏幕 px，完全对齐。以后改小地图覆盖范围/尺寸，scale 一律按 `范围/1024` 写。
## Session 57e（「打不过」修复 + 软暂停 + 自动加点）
- **数值 bug**：`modifier_rogue_creep` 的 `EXTRA_HEALTH_PERCENTAGE` 是加法（最终 = cur + extra/100），`heroHpBonusPct` 旧公式 `(target/cur-1)*100` 把英雄 Boss/精英血量放大 ~3–4 倍（W2 水晶室女 4600 HP）。已改为 `(targetMult - cur)*100`；精英目标倍率 2.2→1.8；普通 Boss 4.0 / 小 Boss 7.0 不变。
- **软暂停**：`onTick` 中 `this.offering || this.openingPending || this.extraShopOpen` → `freezeGameplayForOffer()`（freeze timer/spawn/hazard/skill，并 STOP 敌人 + 清 ForceAttackTarget）；StartGame 立刻 `openingPending=true`；装备库开关由 HUD 发 `rogue_shop_ui {open:0|1}` 同步；开局选牌标题「选择一个强化（已暂停）」。
- **节奏/容错**：清波回 20% max HP；落雷英雄伤害 12%→8%；英雄精英数量 2–6 波 1 个 / 7–11 波 2 个 / 12+ 波 3 个（Boss 波 10 起 +1，W5 无）；技能点 6s 未用自动学习（散弹×4→瞄准→暗杀…）；首波清完金币≥700 且无装备时 toast 提示点左上角「装备库」。
- **实测**：服务器侧 bot（`scratch/bot.lua` + `bot_runner.mjs`，vconsole `mcp_eval` 驱动）修复前 90s 死光 3 命在 W4；修复后连续清完 W1–W20（含 W20 总 Boss）进 W23 才掉第 1 条命，4 命存活到 384s。`npm run build` / `npm test` 14/14 通过。

## Session 58（2026-12-24）—— 商店 2.0 / 开局流派 / 纯正面词条 / 难度档位 / 装备回收
- **设计硬偏好**：装备、强化、环境词条都只给正面效果，不出现任何负面词条/附带惩罚（用户记忆偏好 mem://preference/p1_AQAaGECwmEc）。
- **商店 2.0**（`shop_roll.ts` / `shop_meta.ts` / `shop_catalog.ts` / `basic_shop_data.ts`）：每波开始生成 6 件随机货架（`SHOP_STOCK_SIZE=6`）；品阶 T1–T4 按波次开放；开局流派标签 + 已选强化映射标签给货架加权（每命中 +25%，单件上限 +75%）；金币不足时至少保证 2 件可买。每波最多刷新 2 次、每次 50 金；图鉴只读全量 347 件（基础 190 / 中立 120 / 活动 32 / 自创 5）。不再使用 F4 原生商店/旧分类购买页。
- **装备回收**（`onExtraSell` + HUD `#ExtraShopOwned`）：装备库顶部列出 0..8 槽已装备（目录价），点击回收 → `RemoveItem` + 全额返还金币 + 刷新 net table；消耗品/属性药水不可回收。解决“买满 9 件便宜装后金币花不出去”的死局。弹窗 `ExtraShopFrame` 高 1040px、`ExtraShopGrid` 高 610px，底部提示和关闭按钮不再溢出。
- **开局三大流派**（`styles.ts` / `gamemode.ts` `offerOpeningDraft`）：处决狙击（`unique_assassinate` + 铁阔剑）、弹幕风暴（`unique_split` + 欢欣之刃）、烈焰炮台（`unique_shrapnel` + 食人魔之斧）；分别在强化草稿与商店货架中偏向对应标签。开局草稿 id 仍是独特强化 id（`unique_*`），`draftKind='opening'`。
- **纯正面环境词条**（`run_events.ts`，10 条）：泰坦之握/狂攻/风行/血之渴望/不屈/拾金者/盛宴/命运宠儿/丰收/鹰眼；旧负面词条（玻璃大炮、兽潮、攻速惩罚等）全部移除。`tests` 断言不含减益描述。
- **难度档位**（`difficulty.ts`）：每局开始先三选一（`draftKind='difficulty'`，不可重抽）：
  - 普通：hp 2.6 / dmg 1.35 / 精英HP 2.2 / Boss 4.5 / 小Boss 7.8 / 精英上限 4
  - 困难：3.6 / 1.6 / 2.5 / 4.95 / 8.4 / 4
  - 噩梦：4.8 / 1.9 / 2.85 / 5.4 / 9.0 / 4
  - `difficultyRamp(wave)`：普通怪倍率 W1 25% → W12 100% 线性渐进（避免高倍率前期砸死单体流派）；英雄精英/Boss 的生命保底不吃 ramp。`scaleCreep` 用 ramp 后的 hpMult/dmgMult。顶部 `OmenLabel` 前缀【难度名】，结算面板显示本局难度；难度卡文案用精确倍率（不再 `toFixed(1)` 四舍五入）。
- **HUD/状态**：`rogue_hud.state` 增加 `difficultyName`；`RogueExtraShopTable` 增加 `owned`（`{slot,id,cost}`）与 `rogue_extra_sell` 事件；`OnExtraShopTab` 只剩 `neutral/event/custom` 展示页签（仅图鉴）；货架卡片显示流派标签与“已售出/金币不足/点击购买”。
- **验证**：`npm run build` OK、`npm test` 26/26；实机确认难度三卡、货架 6 卡/刷新 50 金/图鉴、装备回收点击后金币 49431→51431、装备条重排、弹窗完整显示；bot 试玩镜头锁英雄居中（`PlayerResource:SetCameraTarget(0, hero)`）。
- **平衡实测（服务器 bot，`bot.lua` 自动选流派/买最贵可买/自动回收最便宜、`bot_runner.mjs`，kite=0）**：
  - 2.3/1.3 平铺（无 ramp）+ 弹幕风暴：打到 W21 仍满 3 命、连续买换 75 次、4 万金 → 偏易；
  - 2.3/1.3 平铺 + 处决狙击：W3 被怪群围死、W5 结束 → 说明平铺倍率前期对单体流派过狠 → 引入 `difficultyRamp`；
  - 2.6/1.35 平铺（无 ramp）+ 弹幕风暴：W19 开始掉命、W20 最终 Boss 阵亡 → 作为「普通」基准；加 25%→100%@W12 ramp 后前期更平滑、W12+ 压力不变。
  - 3.4/1.55 + 25%→100%@W12 ramp 试做「普通」：bot（命运宠儿+差装备）在 W4–5 连掉两命（前期过严）→ 回退普通为 2.6/1.35，3.6/1.6 改作「困难」；最终构建 2.6/1.35 + 25%→100%@W12 弹幕 bot 清完 W1–20 进 W21（3 命全在、66 次买换、狂攻词条）——普通档对熟练玩家可通关，困难/噩梦提供更高压力。实测日志：scratch `bot_normal_final26.log`。
- **注意**：前文 AGENTS 中「F4 原生商店 / 开局三选一独特强化 / 每波 15 秒 / 旧环境词条」等描述已过时，以本节与 `docs/rules.md` 为准。**未经用户许可不得上传工坊**；用户说在玩游戏时不要 build/attach。

## Session 59 增量（最新口径，覆盖前文）

- **开局顺序**：难度 → 英雄（狙击手/剑圣）→ 流派（每英雄 3 个）→ 本局契约（3 选 1）。`heroes.ts` / `contracts.ts` / `styles.ts`（`heroId`）。
- **可玩英雄**：`npc_dota_hero_sniper`（远程，原 3 流派）与 `npc_dota_hero_juggernaut`（近战，+250 生命/+20 攻/+4 甲/+4 回血/秒/12% 普攻吸血；技能顺序 6 级学无敌斩）。剑圣独特 `unique_whirlwind` / `unique_blood_slash`；`unique_split` 两英雄共用；`UpgradeDef.hero` 过滤专属池。
- **契约**：`contract_blood` / `contract_bulwark` / `contract_greed`，全纯正面。
- **闪避**：HUD `#DashButton` → `rogue_dash` → `onDash()`（380 码、0.5s 60% 减伤、6s CD；`modifier_rogue_dash_guard`）。
- **货架/物品栏**：`SHOP_INVENTORY_SLOTS=6`（槽 0..5），`SHOP_REFRESH_COST=120`，`SHOP_MAX_REFRESHES_PER_WAVE=1`；`shop_meta.ts` 的 `CURATED_POOL_SHORTS` 精选 120 件上架（图鉴仍 347）。
- **重要踩坑**：`RespawnHero(false,false)` 会清除所有 Lua modifier。`reviveHero()` 现在调 `reapplyPermanentModifiers()`（基础强化 + 契约 + `upgradeLevels` 全部 `applyUpgrade` + `relicStacks`）。以后任何常驻 modifier 都要能在该函数恢复。
- **测试**：`npm test` 29/29；`bot_runner.mjs` 支持参数 `<秒> <日志> <kite> <heroId> <contractId> <difficultyId>`，bot 已适配 6 格与英雄/契约草稿。

## Session 60 增量（最新口径，覆盖前文）

- **新增近战英雄「幻影刺客」（`phantom_assassin` / `npc_dota_hero_phantom_assassin`）与 4 个流派**：撒币飞刀（`style_pa_dagger` / `unique_pa_dagger` / 欢欣之刃）、暗影突袭（`style_pa_ambush` / `unique_pa_ambush` / 相位鞋）、魅影硬刚（`style_pa_brawl` / `unique_pa_brawl` / 先锋盾）、玻璃大炮（`style_pa_glass` / `unique_pa_glass` / 铁阔剑）。全部 `hero: "phantom_assassin"` 专属，不进其他英雄池；`RUN_STYLES` 现共 10 条（狙击手 3 / 剑圣 3 / 幻影刺客 4）。
- **PA 基础强化 `modifier_rogue_base_assassin`**：+180 生命、+16 攻击、+3 护甲、+4 回血/秒、8% 闪避。当前 Dota 的 PA 被动闪避是 **`phantom_assassin_immaterial`（4 级，30/40/50/50%）**，`phantom_assassin_blur` 是 1 级主动隐身；`skillOrder` 必须按 `immaterial → dagger → immaterial → phantom_strike → immaterial → coup_de_grace → immaterial → …` 排列（6 级学大招，7 级满闪避，10 级满匕首，12/18 级大招）。
- **四个 PA 独特强化（全部纯正面，绝无负面）**：
  - `unique_pa_dagger` 撒币匕首：每 `interval` 秒（1.2/1.05/0.95/0.85/0.7）自动向 900 码内最近至多 `daggers` 个敌人掷匕首，每把造成攻击力 75+12×(L-1)% 物理伤害（Lv5 再 +15%），每次命中掉 1 金（Lv5 掉 2 金）；`modifier_rogue_u_pa_dagger`，选卡/商店暂停时不触发。仿照窒息匕首粒子 + 音效。
  - `unique_pa_ambush` 瞬影突袭：每 4 次普攻瞬移到 900 码内最远敌人身边，造成攻击力 110+25×(L-1)% 物理伤害，获得 40+10×(L-1) 攻速持续 3s；击杀立刻刷新计数（`modifier_rogue_u_pa_ambush` + `modifier_rogue_pa_ambush_buff`）。
  - `unique_pa_brawl` 魅影横扫：闪避 +10+4×(L-1)%（Lv5 +2%）、最大生命 +90×L；每 1.2s 横扫 350 范围造成攻击力 40+10×(L-1)% 物理伤害并回复总伤害 25+5×(L-1)% 生命（`modifier_rogue_u_pa_brawl`，暂停时不触发）。
  - `unique_pa_glass` 毁灭炮击（玻璃大炮）：所有伤害 +12×L%（Lv5 ×1.25）、攻速 +12×L（Lv5 +15）；每 3 次普攻额外造成攻击力 30+15×(L-1)% 物理伤害并 300 范围 50% 溅射（`modifier_rogue_u_pa_glass`，`ModifierFunction.DAMAGEOUTGOING_PERCENTAGE` + `ATTACKSPEED_BONUS_CONSTANT`）。**没有任何负面词条**——玻璃感来自不投入生存资源的机会成本。
- **UI 重做**：`hud.xml` 的 `#OfferOverlay` 改为全屏遮罩 `OfferOverlay > OfferBackdrop + OfferDock`；选卡/难度/英雄/流派/契约统一为居中横向大卡（英雄金、流派青、契约橙、难度银；图标框 + 分隔线 + 标签胶囊 + 悬停缩放；3 卡/4 卡宽度自适应）。`hud.ts` 给卡片加 `CardType*` 与 `Count3/Count4` 类、限制最多 4 个标签。`hud.css` 重写顶栏、左侧构筑面板、闪避按钮、装备库（6 张大货架卡、圆角金框、悬停缩放）、弹条 Banner（更小的药丸形）与关闭/刷新按钮。**UI 元素 id 未变**。
- **实机验证**：PA UI 选难度→英雄（3 卡：狙击手/剑圣/幻影刺客）→ 4 个流派卡 → 契约；4 个流派 bot 分别实机 75 秒跑通（撒币 W4 / 暗影突袭 W3 / 魅影硬刚 W4 三命 1600 血 / 玻璃大炮 W4），`ab` 在 7 级为 `[1,1,4,1]`（Q1 W1 E4 R1），6 级已学大招；`modifier_rogue_base_assassin` 与各流派 modifier 实际挂载。`npm run build` 通过、`npm test` 30/30。
- **bot harness 更新**：`bot.lua` 增 PA 战斗分支（甩匕、幻影突袭、闪避、近战贴脸）、`styleUnique` 映射（流派卡 offeredIds 是 unique id，不是 style id）；`bot_runner.mjs` 第 8 参数可选 `style_*`。

## Session 61 增量（PA 官方至宝完整装配 + 工坊 1.0.6）

- **官方至宝 = 身体 + 专属武器 + 官方粒子**：`pa_arcana.vmdl` 只是身体（高冠/肩甲/羽披/胸核蓝光），不含双弧刃；完整外观必须再挂 `pa_arcana_weapons.vmdl`（两把细长弧刃）。`ReplaceHeroWith` 生成的 PA **不读** `npc_heroes_custom.txt` override，并会生成 5 个默认 `dota_item_wearable`（`phantom_assassin_weapon/daggers/helmet/shoulders/cape.vmdl`）——这就是之前一直看到默认蓝镰刀/叠壳的根因。
- **运行时实现（`src/vscripts/gamemode.ts`）**：`suppressClientsideWearables()` → `removePaStockWearables()` 按模型路径删默认件 → `spawnPaArcanaWeapon()` 用 `SpawnEntityFromTableSynchronous("prop_dynamic") + SetParent(hero, "!bonemerge")` 绑官方双弧刃 → 重开 `spawnOfficialArcanaParticles()`（CP0/CP4 手动写武器 attach 变换，CP4 位置保持 0 只转朝向，独立 0.03s `ensurePaArcanaFlameLoop()` 高频更新）+ `spawnOfficialArcanaAmbient()`（CP0..3 绑四肢 attach）；`clearPaArcanaLook()` 一并销毁武器 prop 与粒子；`applyPaArcanaLook()` 在 0.05/0.3/0.8s 二次清扫晚生成默认件。`SpawnEntityFromTableSynchronous` 必须 `declare function ... this: void`，否则 TSTL 多传 nil self。
- **注意**：默认 `skin0`（青蓝刃 + style2 橙火）最好看；`SetSkin(2)` 会变灰不要用；PA 不在英雄精英列表，不会误删敌人武器。
- **工坊 1.0.6（22:25 用户授权）**：标题不变，描述更新为三英雄/27 强化/装备库 2.0/契约与难度版，changelog 四行；重新选 `docs/workshop/preview.png`；成功窗确认，publish_data 22:25:58、Steam API file_size 7,694,186。

## Session 62 增量（三英雄封面 + 工坊封面更新，2026-12-24）

- **新封面**：`docs/workshop/cover_three_heroes.png`（2730x1536，16:9，无文字）：PA 官方至宝居中挥橙金双刃火弧，左剑圣持刀突进，右狙击手开火带闪电，背景熔岩角魔 + 怪潮 + 竞技场。`docs/workshop/preview.png` 已设为同一张图；旧封面可从 git `ac1dcb5` 找回。
- **工坊更新**：仅更换封面，标题/描述/版本 1.0.6 不变；changelog 写明封面更新；publish_data 22:43:16、Steam API `time_updated=1798123415`、新 `preview_url` 目视确认是新图。**仍须记住：未经用户许可不得上传工坊。**
- **操作踩坑**：Workshop 的文件选择对话框里，正斜杠/双反斜杠路径会弹「文件名无效。」——用单个 Windows 反斜杠（`split('/').join(String.fromCharCode(92))`）；同名窗口可能有两个（一个被 warning 禁用），先关 warning 再在 enabled 对话框确认。
- **当前用户指示**：用户要自己打游戏；**不要启动/attach 游戏、不要 build 或编译地图**。`npm run build` 与 `npm test`（30/30）最后验证于 Session 61。

## Session 63 增量（2026-12-25，试玩反馈三个 bug）

- **PA 无头修复（重要更正）**：`phantom_assassin_helmet.vmdl` **不能删**——这个默认 wearable 是 PA 的头/脸网格，`pa_arcana.vmdl` 身体只有躯干/高冠，不含头；`PA_STOCK_WEARABLE_MODELS` 现在只含 weapon / daggers / shoulders / cape 4 件。以后调至宝外观时保留 dummy helmet；`applyPaArcanaLook(hero, resetPose, forceModel)` 在 `reviveHero` 用 `forceModel=true` 强制重设至宝模型，实机确认复活后头盔/双弧刃/粒子/构筑 modifier 均保留（原生 `RespawnHero` 后 `GetModelName()` 可能仍报 Arcana 但视觉回退）。
- **英雄尸体清理**：hero class 敌人（Boss/英雄精英）不会自动消失；`onEntityKilled` → `scheduleCorpseCleanup()`（普通 0.8s / Hero 1.2s `RemoveSelf()`），`clearEnemiesNoReward()` 的 `Kill` 后立即 `RemoveSelf()`。
- **属性面板刷新**：modifier 加栈后用 `hero.CalculateStatBonus(true)` 强制刷新。已覆盖 `applyUpgrade`、`addRelic`、`applyPotion`、`rollRunOmen`、`contract_bulwark`、`reapplyPermanentModifiers`、基础 mod 挂载（StartGame/switchHeroForDraft/OnRestart）以及 `modifier_rogue_whirlwind_spin` / `modifier_rogue_pa_ambush_buff`。原生面板不展示的暴击/吸血/溅射/连锁/灼烧/射程等词条仍由「已选强化」UI 文案呈现。
- **实机测试**：用 `VConsoleClient` + `mcp_eval` 驱动；注意 VConsole 命令会把 `;` 拆成多条命令，Lua 字符串用 `[[...]]` 避免引号被吃；`Entities:FindAllByModel(model)` 是冒号语法（TS 侧 `Entities.FindAllByModel` 会编译成 colon）；`GameRules:IsGamePaused()` 会受 `mcp_pause` 影响且 `PauseGame(false)` 当前无法解除，重启验证用 `Stop-Process dota2` 后重新 launch 最稳；测试后恢复 `dota_camera_distance 1200` 并关闭进程。

## Session 64 增量（2026-12-25，随机技能 + 战后补给大弹窗）

- **核心规则**：开局 0 原生技能（`resetHeroAbilities` 删除英雄技能、不自动加点；只留隐藏 `ability_rogue_bolt`、自动普攻、闪避、流派被动、契约、词条）；`skills.ts` 36 技能池（`SKILLS` 12 本命权重 ×3 + 24 跨英雄，12 主动 / 12 被动，`MAX_SKILL_SLOTS=4`、`MAX_SKILL_LEVEL=4`）；`ownedSkills: OwnedSkill[]` 为唯一技能真源，`syncSkillsToHero` 每次按列表 Remove/Add `abilityName` 并 `SetLevel`（被动保持 `hidden=false` 可见在技能栏），`applySkillPick(owned, skillId, replaceId?)` 纯函数（测试覆盖）。主动技能只受冷却；`onTick` 每 tick 把 `hero:SetMana(GetMaxMana())` 回满，所以蓝耗不卡手。技能卡概率由 `desiredSkillCardCount(wave, drought, rng)`：W1=1；drought≥2=1；否则 0/1/2 = 20%/40%/40%，`MAX_SKILL_CARDS_PER_OFFER=2` 且始终留至少 1 张普通强化卡。
- **战后补给弹窗**：清完一波 `onWaveCleared()` → `pendingOffers += 1` → `pumpNext()`；`offerSupplyDraft(true)` 用 `rollSupplyOffer` 生成 3 张卡（技能卡带 `skillDef/needsReplace`，强化卡带 `upgradeDef`），`currentSupplyCards` 为服务器真源；HUD 同 overlay 渲染三选一 + 右侧 `SupplyShelf`（货架/金币/刷新）+ 底部 `SupplyOwned`（6 格原价出售）；点卡只本地 `selectedOfferId`/`selectedReplaceId`，点「出发」发 `rogue_supply_confirm {id, replaceId?}` → `onSupplyConfirm(rawId, rawReplaceId?)` 才写入 `ownedSkills`/`upgradeLevels` 并 `finishOffer()`；未选不能出发；刷新货架走 `rogue_shop_refresh`（每波 1 次、120 金、黄金契约 60 金）；强化重抽 `rogue_reroll` 保持独立（每局 1 次免费之后 100 金）。**HUD 的旧 `ExtraShop*` 节点/按钮已删**（`hud.xml` 只保留左上 重开/规则/图鉴 按钮、`CodexOverlay` 只读图鉴）；`hud.ts` 中旧 ExtraShop CSS/函数残留不再被引用。
- **Boss 连贯流程**：Boss 死亡只入队 `pendingBossRewards`，不立刻弹窗；清波后 `pumpNext()` 优先 `offerBossReward()`（`draftKind="boss"`）；`OnPick` 的 boss 分支结算遗物后不发 `offer_clear`，若 `pendingOffers>0` 直接 `offerSupplyDraft(true)` 在同一 overlay 替换内容；final boss 两次遗物也逐个在同一 overlay 连开。
- **实机踩坑（Session 64）**：① **TSTL 的 `String(x ?? "")` 编译 bug**：会生成全局 `String(nil, x or "")`（attempt to call global 'String'），点「出发」静默卡「正在结算…」；写 Lua 侧代码时避免调用 `String()`/`Number()` 这类全局，统一用 `const id = rawId ?? ""`。② **无效道具**：Dota 当前 `items.txt` 的 `item_ofrenda` / `item_ofrenda_shovel` / `item_ofrenda_pledge` 是占位条目无实体类，`CreateItem` 返回 nil → 已从 `extra_shop_data.ts`、`shop_meta.ts`（`SHOP_TAG_BURN`/`CURATED_POOL_SHORTS`）移除并重生成 `rogue_shop_overrides.txt`（149 条）；以后加装备前先用 `CreateItem` 在运行时验证。③ **VConsole `mcp_eval` 怪癖**：字符串字面量会被首尾加空格（`'x'`→`' x '`），不能用字面量 id 比较；命令 >约 500 字符会无输出；`;` 多语句只执行第一段；`print` 用 IIFE 最稳。④ **`content/` 非 junction**：改完 HUD 必须把 `content/panorama/layout/custom_game/hud.xml`、`styles/custom_game/hud.css`、编译出的 `scripts/custom_game/hud.js` 手动 `Copy-Item` 到真实 addon content 目录再重启游戏。⑤ 物理点击需 `ShowWindow(9)+SetForegroundWindow`，光标移到按钮后停顿约 0.5s 再点击更稳（立即点可能不触发 onactivate）；截图找按钮坐标可用像素扫描金色 bbox。
- **实机验收结论**：清波弹窗选卡/改选/买装备/原价出售/刷新/出发结算/连续下一次补给正常；`ownedSkills` 4 槽与英雄 0..3 能力一致；满槽替换 `崎岖外表→突袭` 后 `ownedSkills`、Q 技能、HUD 图标同步；真实按 Q 施放 `slark_pounce` 进入 14.6s 冷却；6 格满第 6 件货架置灰「背包已满·先出售」并显示红字提示；Boss 遗物→补给 `draftKind` boss→upgrade 同停顿续接。`npm test` 38/38、`npm run build` 通过；`scripts/_tmp_vc.mjs` 已删、测试用 Dota 已关闭；未上传工坊（仍 1.0.6）。
