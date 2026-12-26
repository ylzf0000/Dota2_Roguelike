# Dota 2 Roguelike（类幸存者动作肉鸽）

一个基于 **Dota 2 Workshop Tools**（TypeScript → Lua / Panorama UI）的自定义游戏：自动攻击、波次刷怪、开局选难度/英雄/流派/契约、**开局无原生技能·清波抽技能**（36 技能池 / 4 槽 / Lv4）、清完一波弹出 **战后补给大弹窗**（技能×强化三选一 + 当波 6 件货架 + 6 格原价出售）、27 强化与满级进化、20 波 + 无尽、每 5 波 Boss、三条命保护与死亡重开。

**Steam 创意工坊**：<https://steamcommunity.com/sharedfiles/filedetails/?id=3858675797>（公开，当前 addonversion `1.1.1`，2026-12-26 已发布「神话进阶」及 1.1.1 实机修复；完整发布记录见 [docs/workshop/README.md](docs/workshop/README.md)）。

<p>
  <img src="docs/screenshots/upgrade-pick.jpg" width="49%" alt="升级三选一" />
  <img src="docs/screenshots/gameplay.jpg" width="49%" alt="战斗画面" />
  <img src="docs/screenshots/shop.jpg" width="49%" alt="装备商店" />
  <img src="docs/screenshots/game-over.jpg" width="49%" alt="死亡结算" />
</p>

## 玩法

- 单人游玩（当前为本地工具模式 / 自己开房测试），英雄会自动攻击攻击范围内最近的敌人。
- 右键移动走位（配合射程/移速强化风筝怪群）。
- 击杀敌人获得 **Dota 原生经验**（英雄正常升级）和原生金币赏金。
- **把一波的怪全部杀光才进下一波**（每波配额 `10 + 波次×5` 只，按波次表分批刷出）；清完只暂停一次，弹出 **「战后补给」大弹窗**：左侧三选一（技能卡/普通强化卡共用卡位，点击仅选中可改选）、右侧当波 6 件货架与金币、底部 6 格已装备（点击原价出售），点「出发」才结算并进入下一波；未购买的货架关窗作废，等下波清完再买。强化重抽每局 1 次免费（之后 100 金）；货架刷新 120 金（黄金契约 60 金），每波 1 次，两者分开标注。
- **随机技能（Session 64）**：开局没有任何原生技能，只保留自动普攻、闪避与开局流派被动。36 技能池 = 12 个英雄本命（每个英雄 4 个，权重 ×3）+ 24 个跨英雄精选；主动技能手动释放（Q/W/E/R，只受冷却限制，不靠蓝耗卡手），被动自动生效。最多 **4 个技能槽**，重复抽到升级最高 **Lv.4**；满 4 槽抽到新技能必须选择替换其中一个（新技能从 Lv.1 开始）。第 1 波必出至少 1 张技能卡，之后技能卡约占 40%~50%，连续 2 波无技能卡下波保底 1 张。
- **开局依次选择：难度 → 英雄 → 流派 → 本局契约（均不可重抽）**：
  - **难度**：**普通**（2.6× 生命 / 1.35× 伤害，敌人倍率 W1 25% → W12 100% 渐进）/ **困难**（3.6× / 1.6×）/ **噩梦**（4.8× / 1.9×）。
  - **英雄**：**狙击手（远程）**（原有三大流派）/ **剑圣（近战）**（+250 生命、+20 攻击、+4 护甲、+4 回血/秒，普攻吸血 12%；专属流派：旋风战体 / 嗜血狂战 / 裂空剑舞）/ **幻影刺客（近战）**（+180 生命、+16 攻击、+3 护甲、+4 回血/秒、8% 闪避；四大流派：撒币飞刀 / 暗影突袭 / 魅影硬刚 / 玻璃大炮）。开局均无原生技能，清怪在补给弹窗中抽技能与强化。
  - **流派**（各送 1 件初始装备）：狙击手——处决狙击（送铁阔剑）/ 弹幕风暴（送欢欣之刃）/ 烈焰炮台（送食人魔之斧）；剑圣——旋风战体（送食人魔之斧）/ 嗜血狂战（送铁阔剑）/ 裂空剑舞（送欢欣之刃）；幻影刺客——撒币飞刀（送欢欣之刃）/ 暗影突袭（送相位鞋）/ 魅影硬刚（送先锋盾）/ 玻璃大炮（送铁阔剑）。
  - **本局契约**（三选一，纯正面规则改变）：**嗜血契约**（每次击杀回复 2% 生命，英雄精英/BOSS 额外 15%）/ **铁壁契约**（最大生命 +15%，每清完一波回复 12%）/ **黄金契约**（每次击杀 +4 金币，刷新费用 120→60）。
- 共 **27 个强化**（9 个独特强化，每个英雄的独特强化只进自己的池子）：每个最高 5 级，**满级触发"进化"**；所有强化、装备、契约、词条都只给正面效果，不附带任何负面代价。
- **装备货架已并入「战后补给」弹窗（Session 64，原生 F4 商店与左上「装备库」按钮均已移除）**：每清完一波免费刷新 6 件随机货架，只在该弹窗中购买；可花 **120 金手动刷新**（每波最多 **1 次**；黄金契约 60 金）。**只有 6 格可用物品栏（0..5）**，让每件装备都是真实取舍；买不起或满 6 格时卡片置灰并提示先出售。所有可上架装备**只含正面效果**，货架池为 **121 件精选**（图鉴保留全量 **348 件**），并带流派标签（暴击/弹幕/灼烧/技能/生存/机动/经济/通用）。
- 左上「图鉴」保留**只读全量图鉴**（4 页签：基础 / 中立 / 活动 / 自创 = 348 件），悬停查看原生 tooltip；**已装备回收**在补给弹窗底部 6 格直接点击原价出售（消耗品除外）。
- **神话进阶（Session 66，4 件原创神装）**：凑齐配方组件后，下一波/刷新后的货架会保底把最贵的一张普通卡换成金色【可合成】卡，点击消耗组件 + 手续费合成（结果占 1 格，6 格满包也能合；已持有同名神装时不再出配方卡，避免浪费金币）。四件均纯正面：**三叉戟**（散夜对剑 + 慧光，合 6600：全属性 +20、攻速 +35、移速 +12%、技能伤害 +25%、每第 5 次普攻 500 范围 300 物理 + 300 魔法）；**日冕辉耀**（辉耀 + 圣者遗物，合 8900：攻击 +100、闪避 +20%、900 范围每秒 100 魔法、每 8 秒 3 秒日蚀翻倍并每秒回 2% 最大生命）；**狂战斧·血怒**（狂战斧 + 回音战刃，合 7100：攻击 +85、回血 +15/秒、800 范围 85% 顺劈、每第 4 次普攻 650 范围 180 物理 + 回 8% 最大生命）；**星陨巨炮**（大炮 + 水晶剑，合 8400：攻击 +120、35% 概率 350% 暴击、暴击 450 范围 60% 溅射）。
- **闪避（通用主动技）**：屏幕下方「闪避」按钮（或直接点按钮），瞬间远离最近敌人 380 码并获得 0.5 秒 60% 减伤，冷却 6 秒；冷却剩余显示在按钮上。选卡/暂停期间不可用。
- **三条命保护修复（Session 59）**：阵亡后 2 秒在中心复活并清掉 650 范围内敌人；`RespawnHero` 会清空全部 Lua 修饰器，现在会自动按记录恢复英雄基础强化、契约、所有已选强化与 Boss 遗物，掉命不再丢构筑。
- **敌人**：普通小兵 + 13 种中立野怪（随波次解锁，从狗头人到黑龙）；从第 2 波起每波还会刷出 **1.6–2.0 倍大的 Dota 英雄精英**（18 个英雄：斯温 / 小小 / 潮汐 / 末日 / 原始野兽…，会放范围技、拉人、召唤），第 1 波之后逐步加量。
- 每 5 波出现一个 Boss（6 个英雄 Boss 轮换：斧王 / 莉娜 / 帕吉 / 影魔 / 卓尔游侠 / 虚空假面，模型 1.9 倍；波次只在清完当前波后前进）。
- **地图**：圆形竞技场（直径约 4000，`ARENA_BOUND_RADIUS=2000`），中心留空方便走位，石墙边界围成一圈，装饰/地形沿边缘分布；刷怪点限制在竞技场地面内。
- **全图无迷雾**（`SetFogOfWarDisabled(true)`，整张地图可见）。
- **每局环境词条**：开局随机 1 条（10 条等权池），**全部为纯增益、没有任何负面效果**，例如「风行：攻击速度 +20，移动速度 +40」「不屈：生命回复 +8/秒，护甲 +5」「泰坦之握：攻击力 +25，护甲 +4」，显示在顶栏下方。
- 死亡后显示结算面板（存活时间 / 波次 / 击杀 / 英雄等级 / 本局难度 / 构筑 / 词条），点击 **再来一局** 重新开始（换新英雄：1 级、清空装备与金币）。
- 屏幕保留 Dota 原生**人物面板**（英雄头像 / 血蓝 / 技能栏展示所抽到的 Q/W/E/R 随机技能）、**小地图**、**6 格物品栏**和原生金币显示；自绘顶栏只显示 **波次 / 击杀 / 时间**（原来的「等级」和 XP 条已删除）。开局/补给/结算界面统一为黑金风居中卡片面板。
- 狙击手的外观目标为 Dota 饰品套装 **亚达兰封锁舰传说**（Tales of the Ardalan Interdictor，紫色激光弹道，见下文「外观」）。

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
| 连锁闪电 | 史诗 | 每 4 次攻击电击 2 个敌人（60+35/级，带闪电特效） | 电击 4 个目标，伤害 +50%（身边没有其他敌人时电击当前目标） |
| 灼烧 | 史诗 | 攻击点燃 3 秒（16/秒/级） | 持续 5 秒，伤害 +50% |

### 机制型强化（Session 50 新增）

| 强化 | 稀有度 | 效果 |
| --- | --- | --- |
| 连击专注 `focus` | 稀有 | 连续普通攻击同一目标叠层（最多 8 层）：每层当次伤害 +2%/级；换目标或 3 秒未命中清空。分裂箭不叠层。 |
| 背水一战 `last_stand` | 稀有 | 生命 < 40% 时：攻速 +10/级，承受伤害 -(10+2×等级)%。 |
| 猎杀本能 `hunter_quest` | 史诗 | 任务：获得后累计击杀 30 个敌人 → 攻击 +30、攻速 +20，并回复 15% 最大生命；左侧列表实时显示进度。 |
| 触发专精 `proc_mastery` | 史诗 | 所有触发类伤害（溅射/连锁/灼烧/散弹/暗杀/连击） +20%/级。 |
| 暴击转化 `crit_convert` | 稀有 | 每 1% 暴击率额外 +1% 暴击伤害/级（与「致命」联动）。 |

> 关键词（普通攻击 / 攻击命中 / 触发类）与所有公式见 [docs/rules.md](docs/rules.md)；游戏内左上角 **规则** 与 **图鉴** 按钮可随时查。

## 商店与装备（战后补给弹窗内货架 + 只读图鉴）

- **唯一购买入口**：清完一波弹出的「战后补给」大弹窗右侧 6 件当波货架（游戏已暂停）。Dota 原生 F4 商店与旧的左上「装备库」按钮/独立商店面板均已移除（Session 64），不存在两套价格/两套货币。
- **每波随机货架（6 件）**：每清完一波自动免费刷新 6 件不重复装备；**120 金手动刷新**，每波最多 **1 次**（黄金契约 60 金）；本波已购买的装备显示「已售出 / 本波已购买」，不能重复购买；不在本波货架的物品会被服务器拒绝（`该装备不在本波货架中`）。
- **纯正面池**：所有可上架装备均只含正面效果。消耗品/功能装（TP、真假眼、雾、吃树、药膏等）与带负面效果的装备（疯狂面具、臂章、魂之戒、圣剑，以及带负面属性的中立装 `craggy_coat` / `witless_shako` / `ceremonial_robe` / `red_ledger`）只保留在图鉴中，**永不上架**。
- **标签与流派倾向**：每件可上架装备带 1–2 个展示标签（暴击/弹幕/灼烧/技能/生存/机动/经济/通用，底层可有多标签）。开局流派与已选强化会让匹配标签的装备在货架上权重最高 **+75%**，但不会锁死池子；同时保底至少 2 件当前买得起（开局第 1 波按 150 金预算保底）。
- **费用分档**：按价格分 T1（≤700）/ T2（≤1800）/ T3（≤3500）/ T4（>3500）；T1 仅在 W1–2 出，T2 从 W3 起，T3 从 W6 起，T4 从 W10 起；W14+ 以 T2–T4 为主。
- **购买校验**：必须在本波未售出 6 件中 + 金币足够 + 6 格物品栏（0..5）有空位；用 `CreateItem` + `AddItem` 进 0..5 物品栏，若引擎把它塞进隐藏槽/槽位 ≥6 会自动退款。金币、提示与货架通过 `rogue_hud.extrashop`、`rogue_extra_result` 同步，购买结果（成功绿字 / 失败红字）显示在面板底部。
- **已装备回收**：顶部已装备条显示槽位、图标与目录价，点击发 `rogue_extra_sell {slot}`；服务器移除装备并全额返还金币（属性药水/消耗品除外），然后刷新货架/已装备条/金币显示。
- **只读全量图鉴**：顶栏「全部装备图鉴 / 返回本波货架」切换；4 页签 **基础装备 (190) / 中立装备 (120) / 活动装备 (29) / 自创装备 (9)** 共 348 件，悬停原生 tooltip，仅供浏览不能购买。可上架池为 **121 件精选**（`CURATED_POOL_SHORTS`，含配方组件圣者遗物）；4 件神话进阶只通过配方合成，不在随机货架池中。
- 数据与逻辑：`shop_catalog.ts`（348 件统一目录）→ `shop_meta.ts`（过滤表 + 标签 + 费用分档 + 121 件精选池）→ `shop_roll.ts`（按波次权重抽 6 件、流派加权、可买保底）→ `recipes.ts`（神话配方与保底合成卡）→ `styles.ts`（六流派）/ `heroes.ts`（英雄数据）/ `contracts.ts`（三契约）→ `gamemode.ts`（`shopStock` / `onExtraBuy` / `craftMythicItem` / `onShopRefresh` / `onDash` / 英雄切换与防御性修饰器恢复）。
- 自创装备 9 个：随机货架可买的 5 个 —— 草木之灵 1800 / 烈焰斗篷 2400 / 巨人戒指 2600 / 雷神之锤·真 5200 / 福佑礼盒 600；神话进阶 4 个 —— 三叉戟 6600 / 日冕辉耀 8900 / 狂战斧·血怒 7100 / 星陨巨炮 8400（`src/vscripts/items/rogue_custom_items.ts` + `rogue_custom_items.txt`）；KV 定价由 `npm run gen:shop` 从 `extra_shop_data.ts` 重新生成。

## 人物 UI、小地图与外观

- **人物 UI / 小地图 / 物品栏**：`src/panorama/hud.ts` 通过 `GameUI.SetDefaultUIEnabled` 只隐藏原生顶栏、击杀信息与原生商店相关面板（6/8/12/13），保留 `ACTION_PANEL`（英雄头像/血蓝/技能）、`ACTION_MINIMAP`（小地图）、`INVENTORY_PANEL`/`INVENTORY_ITEMS`（6 格物品栏）和原生金币显示。
- **顶栏**：只显示 波次 / 击杀 / 时间 —— 原来的自绘「等级」与 XP 条（跟原生等级对不上）已删除；等级看原生英雄面板。
- **升级与补给**：使用 Dota 原生经验/等级（原生人物面板）。强化与技能**不再**按等级给——每清完一波打开一次「战后补给」弹窗（Session 64：三选一 + 货架 + 原价出售 + 出发结算合并）。`OnRestart` 用 `PlayerResource:ReplaceHeroWith(...)` 换一个新英雄（回到 1 级，清空 XP / 技能 / 强化），并把旧英雄 `RemoveSelf()`。
- **小地图**：使用 512×512 俯视 TGA（`content/materials/overviews/rogue_arena.*`）与 `game/resource/overviews/rogue_arena.txt`（`pos_x -3000, pos_y 3000, scale 5.8594`）。注意 Dota 的 overview 配置按 **1024 宽虚拟画布**换算世界跨度（`worldSpan = 1024 × scale`），与 TGA 实际尺寸无关；`scale = 6000 / 1024 = 5.8594` 对应世界半径 ±3000（竞技场半径 2000 + 外圈）。实机已核对 hero 在 (0,0) 与 ±1500 位移时小地图图标位置对称正确。如果小地图再次变空白，重新执行 `dota_minimap_create` 并重载地图即可。
- **狙击手外观**：`game/scripts/npc/npc_heroes_custom.txt` 覆盖 `npc_dota_hero_sniper`，用 `Creature → AttachWearables → ItemDef` 挂上 **亚达兰封锁舰传说 / Tales of the Ardalan Interdictor** 五件套（ItemDef `14971` 武器 / `14968` 头 / `14970` 肩 / `14969` 臂 / `14972` 背）。换套装 = 改这 5 个 ItemDef（`scripts/items/items_game.txt` 里任意狙击手套装）并**重启游戏**（KV 不能热更）。**注意这个 KV 的注释必须是纯 ASCII**——带中文注释会导致整个覆盖不生效。
- **幻影刺客外观（运行时官方至宝 Manifold Paradox 装配）**：草稿通过 `ReplaceHeroWith` 创建的 PA 不读 `npc_heroes_custom.txt` override，因此外观由 `GameMode.applyPaArcanaLook()` 在选人/重生时运行时装配：使用 `pa_arcana.vmdl` 至宝身体（`SetOriginalModel` + `SetModel` + `AddActivityModifier("arcana")` + `SetSequence("arcana_idle")`）+ 官方专属武器 `pa_arcana_weapons.vmdl`（双弧刃；身体模型不含武器顶点）。`ReplaceHeroWith` 流程会在服务器生成 5 个默认 `dota_item_wearable`（`phantom_assassin_weapon/daggers/helmet/shoulders/cape.vmdl`）且不读 KV override，所以 `applyPaArcanaLook` 运行时 `removePaStockWearables()` 删掉武器/飞刀/肩/披风 4 件，**保留 `phantom_assassin_helmet.vmdl`（它实际承载头部/脸部网格，删掉会让 PA 无头）**，再用 `spawnPaArcanaWeapon()` 生成 `prop_dynamic` 并 `SetParent(hero, "!bonemerge")` 绑到武器骨骼；`suppressClientsideWearables()` 关闭客户端 loadout 防叠加，并在 0.05/0.3/0.8s 二次清扫晚生成的默认件。`GameMode.Precache` 需注册 `PA_ARCANA_MODEL` 与 `PA_ARCANA_WEAPON_MODEL`；切换英雄/重生时 `clearPaArcanaLook()` 清理粒子与该 prop。常驻特效走**官方至宝原版粒子**：把官方 `phantom_assassin_arcana_elder_smith` 里的 `pa_arcana_blade.vpcf`、`pa_arcana_blade_a..g/_null`、`pa_arcana_blade_ambient_a/b.vpcf` 共 12 个文件复制到 `game/particles/pa_arcana_official/`，把内部 `m_ChildRef` 路径改到本地目录，**保留** `pa_arcana_blade.vpcf` 里官方的 CP4 pre-emission 操作（`m_bDisableOperator` 不要加：它们负责把快照贴到武器上，禁用后刀焰会飘在空气里）；用 `resourcecompiler.exe` 编译成 `.vpcf_c` 随仓库发布。`GameMode.Precache` 必须 `PrecacheResource("particle", ..., context)` 注册两条 ambient（官方粒子**不 precache 完全不渲染**）；`spawnOfficialArcanaParticles()` 以 `WORLDORIGIN` 创建左右两把刀的 ambient，`SetParticleControl(id, 26, Vector(100, 0, 0))` 选 Style 2 火焰模式；再由独立 0.03s 快速定时器 `ensurePaArcanaFlameLoop()` 高频调用 `updatePaArcanaFlames()`（主循环 onTick 只有 0.25s，挥刀时会明显拖尾脱节），每帧把 `attach_attack1/2` 的 `GetAttachmentOrigin/Angles` 写入 CP0（位置+旋转）和 CP4（位置保持 `(0,0,0)`、只写旋转），快照即随双刃正确旋转并贴住刀身拖出官方级火焰尾迹。另把官方 `pa_arcana_elder_ambient.vpcf` 及其手/腿/飘带子粒子共 13 个文件（`pa_arcana_elder_*`）一起复制、改路径并编译，`spawnOfficialArcanaAmbient()` 以 `ABSORIGIN_FOLLOW` 挂在英雄身上，用 `SetParticleControlEnt(..., POINT_FOLLOW, ...)` 把 CP0..3 绑到 `attach_leg_r/leg_l/hand_r/hand_l`，补上官方全身金色余烬与火焰飘带。切换英雄/重生时 `clearPaArcanaLook()` 销毁所有粒子并重建。
- ⚠️ **已知问题（外观混穿）**：Dota 会把**玩家账号自己装备的狙击手饰品**（比如基恩巨枪 Muh Keen Gun）也套到英雄身上，和 KV 的亚达兰混穿。试过 `"DisableWearables" "1"`：玩家饰品没了，但 `AttachWearables` 也不显示（变成裸默认模型）→ 未采用；`dota_clientside_wearables 0` 与老的 CosmeticLib（靠 `dota_item_wearable` 子实体）在当前版本也无效（现在 hero 没有 wearable 子实体）。临时办法：在 Dota 的 装备/兵器库 里把狙击手的自有饰品卸下；根治方案待查。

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
│   ├── common/events.d.ts            # 自定义事件与 net table 的类型声明
│   ├── panorama/hud.ts               # HUD 客户端逻辑（编译为 content/panorama/scripts/custom_game/hud.js）
│   └── vscripts/
│       ├── gamemode.ts               # 游戏主循环（接线层）：波次/Boss/选卡/重抽/词条/死亡/重开
│       ├── roguelike/                # upgrades.ts 文案/标签 + upgrade_values.ts 数值唯一来源
│       │                             # + draft.ts 权重抽取 + rng.ts + run_events.ts 纯增益词条 + attack_context.ts
│       │                             # + shop_catalog.ts（347 件统一目录）+ shop_meta.ts（过滤/标签/分档）
│       │                             # + shop_roll.ts（随机货架）+ styles.ts（10 流派：狙击手 3 / 剑圣 3 / 幻影刺客 4）
│       │                             # + heroes.ts（三英雄数据与技能顺序）+ contracts.ts（三契约）+ difficulty.ts
│       │                             # + wave_table.ts（20 波 + 无尽）+ basic/extra_shop_data.ts
│       ├── items/rogue_custom_items.ts  # 5 个自创装备的 item_lua 实现
│       ├── modifiers/rogue_modifiers.ts  # 全部 modifier 实现
│       ├── lib/                      # tstl-utils、dota_ts_adapter、timers
│       └── mcp_debug.lua             # MCP DebugSDK（开发调试用，可选）
├── content/panorama/
│   ├── layout/custom_game/hud.xml    # HUD 布局（顶栏/选卡/结算）
│   ├── styles/custom_game/hud.css    # HUD 样式
│   └── scripts/custom_game/          # 编译产物（.gitignore 忽略）
├── content/maps/rogue_arena.vmap     # 地图源文件（编译 .vpk 不入库；保留原生商事实体但运行时已移除商店）
├── content/materials/overviews/      # 小地图源素材（dota_minimap_create 生成）
├── game/
│   ├── addoninfo.txt                 # 地图登记（rogue_arena）
│   ├── resource/overviews/rogue_arena.txt  # 小地图坐标/缩放
│   ├── scripts/custom_net_tables.txt # 声明 rogue_hud net table
│   └── scripts/npc/
│       ├── npc_abilities_custom.txt
│       ├── npc_items_custom.txt      # #base 引入 items/rogue_shop_overrides.txt + items/rogue_custom_items.txt
│       ├── items/                    # rogue_shop_overrides.txt（152 件定价/可购）+ rogue_custom_items.txt（5 个自创装备）
│       └── npc_heroes_custom.txt     # 狙击手饰品覆盖（AttachWearables，纯 ASCII 注释！）；PA 至宝走运行时装配
├── scripts/                          # install / launch / copy-debug 脚本
├── tests/                            # 纯逻辑测试（npm test；编译到 tests/.build，不入库）
├── docs/rules.md                     # 关键词/规则/数值表（游戏内「规则」同款）
├── docs/studies/                     # 福佑大乱斗研读报告（1983429858）
├── docs/screenshots/                 # 截图（gameplay / upgrade-pick / shop / game-over）
├── STATUS.md                         # 开发进度与踩坑记录
└── package.json
```

## 开发

```bash
npm run dev          # 监听编译（panorama + vscripts）
npm run build        # 一键编译（含把 DebugSDK 拷进 game/）
npm test             # 纯逻辑测试：数值/文案单源、权重抽取、RNG、词条、攻击上下文、商店货架/流派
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
- **已追加**：原生人物 HUD / 小地图 / 物品栏、Dota 原生装备商店（**已被统一装备库取代**）、狙击手饰品套装 **亚达兰封锁舰传说**（Ardalan Interdictor）、商店 2.0（每波 6 件随机纯正面货架 + 50 金刷新 + 全量图鉴 + 流派标签）、开局三大流派、纯增益环境词条。
- 后续可做：主动技能 / 冲刺、遗物构筑、更多敌人类型与强化、音效、存档与解锁、饰品套装切换、联机合作。

## 致谢与许可

- 基于 [ModDota TypeScriptAddonTemplate](https://github.com/ModDota/TypeScriptAddonTemplate)（MIT）
- 类型声明：[@moddota/dota-lua-types](https://github.com/ModDota/TypeScriptDeclarations)、[@moddota/panorama-types](https://github.com/ModDota/TypeScriptDeclarations)
- 由 [Dota2_Workshop_MCP](https://github.com/ex3lite/Dota2_Workshop_MCP) 工具链辅助开发（本项目使用其分叉：[ylzf0000/Dota2_Workshop_MCP](https://github.com/ylzf0000/Dota2_Workshop_MCP)）
- 本仓库采用 MIT License（见 [LICENSE](LICENSE)）
