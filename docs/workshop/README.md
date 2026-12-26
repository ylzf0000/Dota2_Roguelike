# Steam Workshop 发布信息

- **Workshop ID**: `3858675797`
- **链接**: https://steamcommunity.com/sharedfiles/filedetails/?id=3858675797
- **标题**: Dota 肉鸽幸存者 — Sniper Roguelike
- **可见性**: 公开
- **首次发布**: 2026-12-19 13:34（本地时间）
- **最近更新（addonversion 1.1.1 修复版）**: 2026-12-26 15:10:16（本地时间，Steam API `time_updated=1798269016`；publish_data 15:10:07）
- **内容更新**: 修复正常模式实机问题：英雄精英/Boss 尸体残留巨型武器与橙色 ERROR（击杀瞬间剥离饰品 + 每 0.5s 清扫）、PA 至宝晚生成的默认镰刀（持续清理只保留头盔 + 客户端饰品关掉）、刀焰飘空（官方快照 CP6 绑定武器骨骼）；标题/描述/封面不变
- **上一次内容更新（addonversion 1.1.0「神话进阶」）**: 2026-12-26 12:35:49（本地时间，Steam API `time_updated=1798259749`；publish_data 12:35:19）
- **1.1.0 内容**: 随机技能系统（36 技能池/4 槽）、战后补给大弹窗（选卡+6 件货架+原价回收+刷新）、4 件原创神话进阶神装与金色保底合成卡、348 件图鉴/121 件精选货架、装备图标等比修复；同时包含 PA 无头/英雄尸体清理/属性面板刷新修复
- **最近封面更新**: 2026-12-24 22:43:35（本地时间，Steam API `time_updated=1798123415`；封面仍为三英雄主视觉）
- **上一次内容更新（Session 61 三英雄 + PA 至宝 + 商店 2.0）**: 2026-12-24 22:25:58（本地时间）
- **大小**: ≈7.43 MB（Steam API file_size 7,791,459 bytes；staging vpk 7,791,266 bytes）

## 发布材料
- `game/addoninfo.txt` — addontitle / addonauthor / addonversion / addonTagline / addonDescription
- `game/resource/addon_english.txt`、`game/resource/addon_schinese.txt` — `addon_game_name` 本地化
- `docs/workshop/preview.png` — 2730x1536 当前线上封面（三英雄主视觉：幻影刺客至宝居中挥橙金双刃、左剑圣、右狙击手，背景熔岩角魔与怪潮；无文字版）
- `docs/workshop/cover_three_heroes.png` — 同一张新封面的源文件备份（`preview.png` 的副本）

## 怎么更新（重新上传）
1. `npm run build`（或 `addon_build`）。
2. 启动 Workshop Tools：`dota2.exe -novid -disable_stall_monitor -tools -addon dota_roguelike -console -dev -uidev -vconport 29000`。
3. 控制台输入 `assetbrowser` 打开 Asset Browser → 工具栏上的 Steam 图标 → 打开 **Workshop Manager**。
4. 点列表里已发布的条目 → 上传按钮（↑）→ 直接「提交」即可覆盖更新。
   - 更新时**必须重新选 `docs/workshop/preview.png`**（否则可能报错误代码 2 / 预览为空）；改 changelog；标题可用 UIA ValuePattern 填入。
   - Session 50（12-19 20:10）上传：标题去掉 v2、描述更新为 21 强化版；Session 51（12-19 20:25）上传：changelog = 暗杀光点根因修复，addonversion 1.0.4；Session 52（12-20 14:22）上传：更换新封面 `docs/workshop/preview.png`（标题/描述不变），changelog 写明更新封面，addonversion 1.0.5。Session 61（12-24 22:25）上传：addonversion 1.0.6，标题保持 `Dota 肉鸽幸存者 — Sniper Roguelike`，描述更新为三英雄/27 强化/商店 2.0 版，changelog 记剑圣+幻影刺客（官方至宝）、新地图与敌人、商店 2.0/难度/契约、UI 翻新，重新选择 `docs/workshop/preview.png`；成功提示「物品已成功更新至 Steam 创意工坊！」，publish_data 22:25:58、Steam API file_size 7,694,186 确认。Session 62（12-24 22:43）上传：仅更换封面主视觉为三英雄新图（标题/描述不变），changelog 写明更新封面，重新选择 `docs/workshop/preview.png`；成功提示「物品已成功更新至 Steam 创意工坊！」，publish_data 22:43:16、Steam API time_updated 22:43:35 确认，新 preview_url 已核验为新图。**Session 66（12-26 12:35，用户授权）上传 1.1.0「神话进阶」**：标题保持 `Dota 肉鸽幸存者 — Sniper Roguelike`，描述更新为随机技能/战后补给/348 图鉴/4 件神话进阶版（中英双语，1555 字），changelog 5 条（随机技能、战后补给、神话进阶 4 神装、图鉴 348 + 图标修复、PA 无头/尸体/属性面板修复），重新选择 `docs/workshop/preview.png`；成功提示「物品已成功更新至 Steam 创意工坊！」，publish_data 12:35:19（staging vpk 7,785,806 bytes）、Steam API time_updated 12:35:49 / file_size 7,785,999 / visibility=0；开包核对 VPK 内 `addonversion=1.1.0`、`scripts/vscripts/roguelike/recipes.lua`、`item_rogue_{trident,sun_radiance,blood_fury,star_cannon}`、`hud.vjs_c` 含 `stretch-to-fit-preserve-aspect` 与 `RecipeCard`、中英文本地化均已更新。**Session 67（12-26 15:10，用户授权「更新吧」）上传 1.1.1 修复版**：标题/描述/封面不变，changelog 4 条修复（尸体残留 ERROR/巨型武器、PA 原版镰刀、刀焰飘空、客户端饰品服务器端渲染）；成功提示「物品已成功更新至 Steam 创意工坊！」，publish_data 15:10:07（staging vpk 7,791,266 bytes）、Steam API time_updated 15:10:16 / file_size 7,791,459 / visibility=0；开包核对 VPK 内 `addonversion=1.1.1`、`gamemode.lua` 含 `removeChildProps` / `sweepVisualGarbage` / `PA_ARCANA_SNAPSHOT_CP6` / `dota_clientside_wearables`、`hud.vjs_c` 含 `dota_clientside_wearables` 与 `stretch-to-fit-preserve-aspect`、4 件 `item_rogue_*` 仍在。
5. 上传后 ID 不变；可在 `...\dota 2 beta\game\dota_addons\vpks\3858675797\publish_data.txt` 看最后一次发布信息。

## 备注
- Workshop Manager 是 Qt 窗口（class `Qt5152QWindowIcon`），不是 SDL_app；抓图/点击要用窗口屏坐标。
- 「创意工坊发布」对话框比 1440p 屏还高（1203x1423），用 UI Automation（ValuePattern/InvokePattern）填表最方便。
- 首次发布后，Steam Web API `ISteamRemoteStorage/GetPublishedFileDetails/v1/` 可查到条目信息。
