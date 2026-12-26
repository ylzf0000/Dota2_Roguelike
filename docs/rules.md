# 规则与关键词（Session 50 起）

> 游戏内「规则」按钮显示的是同一套内容的精简版。改规则或改文案时两边一起更新。
> 所有强化数值的唯一来源：`src/vscripts/roguelike/upgrade_values.ts`。

## 战斗语义

| 词 | 定义 | 我们的实现 |
|---|---|---|
| **普通攻击** | 英雄自己完成的一次完整普攻。 | 非 split 上下文里的 `ON_ATTACK_LANDED`。只认普通攻击的强化（连击专注）在 `isSplitArrow()` 时直接跳过。 |
| **攻击命中** | 任意攻击成功命中：普通攻击 + 由强化产生的额外攻击（分裂箭的每支箭）。 | 分裂箭调用 `PerformAttack(..., fakeAttack=true)` 触发一次真正的攻击事件；`runSplitArrow` 上下文保证 **不会再次分裂**。 |
| **技能命中** | 英雄的 Dota 原生技能（如【暗杀】）在施法后第一次命中目标。 | 目前只用于「范围处决」：`entity_hurt` 的 inflictor 为 `sniper_assassinate` 时触发。 |
| **触发类伤害** | 由强化追加的伤害：溅射、连锁闪电、灼烧、榴霰弹、暗杀（追踪弹/AOE）、连击专注的额外伤害。 | 这些 `ApplyDamage` 都过 `scaleProcDamage(hero, dmg)`，受「触发专精」+20%/级加成。 |

### 分裂箭（`unique_split`）

- 每次**普通攻击**后，对目标 400 范围内最近的 `targets` 个其它敌人各射一箭。
- 每箭造成 `factorPct`% 伤害（Lv1 55% … Lv5 75%，每级 +5%），目标数 Lv1-2=2、Lv3-4=3、Lv5=4。
- 每支箭用 `PerformAttack(fakeAttack=true)` 触发一次**真正的攻击特效/法球**与其余 `ON_ATTACK_LANDED` 类效果（一次，不重放）。
- `runSplitArrow(splitDmg, ...)` 期间：`isSplitArrow()` = true → 分裂箭模块本身不再次分裂；只认普通攻击的（连击专注）不叠层；`attackDamageFor(event.damage)` 返回真实箭伤而不是 fake attack 的极小伤害 → 吸血/溅射按真实箭伤计算。
- 暴击在 split 上下文里不重新掷骰；箭伤 `splitDmg = 主攻击的 event.damage × factor`，所以主攻击暴击时分裂箭继承（伤害已含在主攻击 event.damage 里）。
- 这是规则，不是「每次遇到 bug 再补一句」：改分裂箭时请保持此表成立，并跑 `npm test`（attack_context 测试）。

## 升级抽取

- 每清完一波给 1 次三选一；同时只显示一张草稿，其余按 `pendingOffers` / `pendingBossRewards` 排队。**选卡期间软暂停**：onTick 冻结计时/刷怪/落雷/Boss 技能，并每 0.2s 对存活的敌人 `SetForceAttackTarget(undefined)` + STOP；选完自动恢复。开局草稿同样暂停（选完第 1 波才开始）。打开左上角「装备库」面板也会同样软暂停。
- 清完一波恢复 **20% 最大生命**（基础续航；`omen_feast` 的每波回血额外叠加）。
- 若还有未花掉的技能点，经过 6 秒宽限后**自动学技能**：按 散弹×4 → 瞄准 → 暗杀 → 瞄准 → 爆头 … 的顺序（玩家可自己先点；首次自动学习会弹横幅提示）。
- 开局：先选**本局难度**（普通 / 困难 / 噩梦），再选**开局流派**（处决狙击 / 弹幕风暴 / 烈焰炮台）。流派自带对应独特强化（暗杀 / 分裂箭 / 榴霰弹）与一件纯正面初始装备，并让后续强化草稿与随机货架略微偏向该流派标签。难度与流派草稿都不能重抽。
- 难度与流派选完才开始第 1 波（选卡/浏览装备库期间软暂停）。
- 普通池：所有未满级的强化（21 个 = 17 普通 + 3 独特 + 范围处决）。**品质现在真的参与权重**：
  - 普通 = 5，稀有 = 3，史诗 = 2（`RARITY_WEIGHTS`）；`unique` 标记的强化进普通池后权重 ×0.6。
  - `rarity` 同时决定卡框颜色（0 普通银、1 稀有蓝、2 史诗紫）。
- 重抽：每局默认 1 次免费，**命运宠儿** 词条再 +1；之后每次 100 金。只能重抽 `upgrade` 或 `boss` 草稿；难度/流派草稿不能重抽。重抽不换 `draftKind`，也不会动 `upgradeLevels`。
- 高稀有度不一定更好；只是更稀有。

## 新强化（Session 50）

| id | 名称 | 类型 | 规则 |
|---|---|---|---|
| `focus` | 连击专注 | 叠层 / 普通攻击 | 连续普通攻击同一目标，每次 +1 层，最多 8 层；每层当次伤害额外 +2%×等级。换目标或 3 秒未命中清空。分裂箭不叠层。 |
| `last_stand` | 背水一战 | 条件 / 生存 | 生命 < 40%：攻速 +10×等级，承受伤害 -(10 + 2×等级)%。 |
| `hunter_quest` | 猎杀本能 | 任务 / 成长 | 获得后累计击杀 30 个敌人：攻击 +30、攻速 +20，并立刻回复 15% 最大生命。进度显示在左侧列表。 |
| `proc_mastery` | 触发专精 | 触发类 | 触发类伤害 +20%/级（最高 +100%）。 |
| `crit_convert` | 暴击转化 | 转化 | 每 1% 暴击率，额外 +1% 暴击伤害/级（Lv5 → 每 1% 暴击率 +2%）；由「致命」提供暴击率。 |

## 每局环境词条（`run_events.ts`，10 条，全部纯正面）

> 设计规则：所有词条只给增益，不附带任何负面效果/额外惩罚（用户明确要求）。

| id | 名称 | 效果 |
|---|---|---|
| omen_titan | 泰坦之握 | 攻击力 +25，护甲 +4 |
| omen_frenzy | 狂攻 | 造成伤害 +30%，攻击距离 +80 |
| omen_wind | 风行 | 攻击速度 +20，移动速度 +40 |
| omen_vampire | 血之渴望 | 攻击吸血 +8%，生命回复 +4/秒 |
| omen_unyielding | 不屈 | 生命回复 +8/秒，护甲 +5 |
| omen_greed | 拾金者 | 每次击杀 +3 金币，击杀 Boss 额外 +50 金币 |
| omen_feast | 盛宴 | 每清完一波回复 12% 最大生命 |
| omen_destiny | 命运宠儿 | 本局额外 +1 次免费重抽 |
| omen_harvest | 丰收 | 每次击杀额外 +2 金币，每清完一波回复 5% 最大生命 |
| omen_eagle | 鹰眼 | 攻击距离 +120，攻击速度 +10 |

- 每局开局（StartGame / OnRestart）用同一 `Rng` 权重随机抽 1 条，写进顶部 OmenLabel（前缀【难度名】）和结算面板。
- 属性类由 `modifier_rogue_omen`（params）提供；规则类由 GameMode 读 `runOmen`（killGold/bossKillGold/waveHealPct/extraReroll）。

## 商店 2.0：随机货架 + 全量图鉴（Session 58）

- **每波 6 件随机货架**（`SHOP_STOCK_SIZE=6`，`shop_roll.ts`）：只从「纯正面」池抽；品阶 T1–T4 按波次开放（W1–2 仅 T1；W3–5 T1/T2；W6–9 引入 T3；W10–13 引入 T4；W14+ 以 T2–T4 为主）。开局流派与已选强化会给对应标签加权（每命中 +25%，单件最多 +75%）；金币不足时至少保证 2 件买得起。
- **刷新**：每波最多 2 次，每次 50 金（花原生金币）；新一波自动换新货架。
- **只读全量图鉴**：图鉴页签列出全部 347 件（基础/中立/活动/自创），不售卖、不随波次变化；装备差异只靠机制/触发条件/槽位/金币/货架机会成本，**没有任何负面词条**。
- **购买**：HUD 卡片左键购买，价格从原生金币扣，进 0..8 物品槽；金币不足/背包已满会拒绝并在面板内提示。
- **回收**：装备库顶部「已装备」条可点击回收，按目录价**全额返还**金币并移除该装备（消耗品/属性药水不可回收）。

## 难度档位（Session 58，`difficulty.ts`）

| id | 名称 | 敌人生命 × | 敌人伤害 × | 英雄精英生命 × | 普通 Boss × | 小 Boss × | 英雄精英上限 |
|---|---|---|---|---|---|---|---|
| normal | 普通 | 2.6 | 1.35 | 2.2 | 4.5 | 7.8 | 4 |
| hard | 困难 | 3.6 | 1.6 | 2.5 | 4.95 | 8.4 | 4 |
| nightmare | 噩梦 | 4.8 | 1.9 | 2.85 | 5.4 | 9.0 | 4 |

- 每局开始时先三选一（不能重抽，不消耗金币）；`scaleCreep` 对普通怪把生命/伤害乘数作为额外百分比叠加；英雄精英/Boss 使用档位中的绝对生命保底倍数（见波次一节）。
- **难度渐进（`difficultyRamp`）**：普通怪的生命/伤害乘数按波次线性生效——第 1 波 25%、第 12 波起 100%（避免高倍率前期砸死单体流派）。卡面上的倍率是第 12 波后的满额倍率；英雄精英/Boss 的生命保底不受 ramp 影响。
- 顶部词条栏带【普通/困难/噩梦】前缀；结算面板显示本局难度。

## 波次、Boss 与敌人原型（Session 57，`wave_table.ts`）

- 波次表的唯一来源：`src/vscripts/roguelike/wave_table.ts`。1–20 波是显式批次表（每批 `at` 秒 / `unit` / `count` / 可选 `hpPct` `dmgPct` `gold` `arch` `stackDelta`），总量仍等于旧的 `10 + 5×波次`（W1 15 → W20 110）；21 波起为程序化无尽波（总量 `110 + (波次-20)×8`，每 5 波额外 +10% 批次强度）。
- 词条 `omen_horde`：每批数量 ×1.2 四舍五入、至少 1 只；不修改源表。
- Boss：每 5 波一个英雄 Boss（`HERO_BOSSES` 轮换，`bossTierFor(wave)` 决定档位）。
  - 普通 Boss（W5/15/25…）：模型 ×1.9，额外 +8 层，1 次 Boss 掉落草稿。
  - 小 Boss（W10/30/50…）：模型 ×2.1，额外 +12 层，击杀 +150 金，1 次草稿。
  - 总 Boss（W20/40/60…）：模型 ×2.35，额外 +18 层，击杀 +300 金，**2 次**草稿。
- 英雄精英（18 个）不再占波次配额，在波次开始的第一个 tick 出场。数量：W2–6 每波 1 个；W7–11 每波 2 个；W12+ 每波 3 个；Boss 波 W10 起再加 1 个（W5 无精英，只有 Boss）。波次结束条件：所有批次已放出 + 精英已全部出场 + 场上敌人清空。
- **英雄 Boss / 精英血量保底（Session 57 实机验证修正，S57e 修公式）**：英雄单位基础血量小（600–1100），纯波次系数 `0.10×1.18^(stack-1)` 在低波会把它们削成纸（W5 斧王仅 ~510 HP，没放技能就被秒；W2 精英 ~180 HP）。`gamemode.ts` 的 `heroHpBonusPct(stack, targetMult)` 通过 `scaleCreep` 的 `hpPct` 把英雄血量顶到目标倍数：精英 **1.8×** 基础血、普通 Boss **4.0×**、小 Boss **7.0×**（总 Boss 保持纯指数，已足够肉）；指数超过目标倍数后自然交回指数曲线。只加血不改伤害。
  - ⚠️ S57e 修复：`modifier_rogue_creep` 的 `EXTRA_HEALTH_PERCENTAGE` 是**加法**（最终 = cur + extra/100），旧公式 `(target/cur - 1)*100` 实际把 W2 水晶室女顶到 **4600 HP**（约目标值的 3.4 倍，W5 斧王也上万）；改为 `(targetMult - cur) * 100` 后 W2 精英约 = 1.8× 基础血。
- **Boss / 英雄精英会真正放技能（不是只平 A）**：每个 Boss 与精英都带 `kit: BossAbilityDef[]`（原版 Dota 技能 key + 类型 `target/point/no_target` + 等级上限 + 触发距离 + 可选施法锁定时间）。每 5s（`BOSS_SKILL_INTERVAL`）`castBossSkill()` 按轮转游标 `skillIdx` 尝试施放；`tryBossAbility()` 用 `ExecuteOrderFromTable` 下单（`UnitOrder.CAST_TARGET / CAST_POSITION / CAST_NO_TARGET`，`AbilityIndex = ability.entindex()`），施法前摇、动画、音效、特效、冷却、伤害与眩晕全部交给引擎。技能等级 = `min(技能上限, ceil(波次/5))`（1-5 波 1 级、6-10 波 2 级 … 16+ 满级）。
  - 下发前先 `SetForceAttackTarget(undefined)` 解除追杀钉住；`castUntil`（默认 0.9s，引导类 1.8–3.2s）内 chase 循环跳过该单位，`unit.IsChanneling()` 也算施法中，避免打断施法。技能 key 加载失败（`info.kitBroken`）时才回退旧脚本技能 `nova/pull/summon`（`castLegacySkill`）。
  - Boss 技能组：斧王=战斗饥渴 / 狂战士之吼 / 淘汰之刃；莉娜=龙破斩 / 光击阵 / 神灭斩；帕吉=肉钩 / 肢解；影魔=毁灭阴影×3 / 魂之挽歌；卓尔游侠=狂风 / 多重射击；虚空假面=时间漫游 / 时间膨胀 / 时间结界。
  - 英雄精英各 1 个原版技能：斯温=风暴之锤、水晶室女=冰封禁制、巫妖=霜冻新星、小小=山崩、龙骑士=神龙摆尾、裂魂人=幽冥一击、混沌骑士=混乱之箭、撼地者=沟壑、食人魔魔法师=火焰爆轰、半人马=马蹄践踏、冥魂大帝=冥火暴击、潮汐猎人=巨浪、军团指挥官=压倒性优势、末日使者=末日、原始野兽=原始咆哮、不朽尸王=墓碑、齐天大圣=棒击大地、哈斯卡=牺牲。
- 敌人原型 `arch`（批次未写时按 `defaultArchetype(unit)`）：
  - `dasher`（豺狼刺客 / 半人马）：每 3.4s 在 320–1250 距离内朝英雄瞬移突进最多 330 距离。
  - `turret`（远程兵种）：原地不动，3.6s 一次对英雄当前位置放 1.2s 闪电预警，随后 240 范围爆炸（5% 最大生命 + 10 + 波次×2 魔法伤害，可走位躲开）。
  - `exploder`（狗头人）：进入 260 范围后停下点引信 0.9s，随后 300 范围自爆（7% 最大生命 + 10 + 波次×3 魔法伤害）；自爆无攻击者 → 不给击杀数/金币。
  - `flyer`（鹰身女妖）：生成时基础移速 ×1.3。
- 首次出现：W4 自爆 + 冲刺，W6 飞行，W7 炮台。
- `modifier_rogue_creep` 的 `OnCreated(kv)` 读取 `{hpPct, dmgPct}`，叠加在波次缩放之上（非英雄乘进 BaseMaxHealth / BaseDamage；英雄加到 EXTRA_HEALTH / BASEDAMAGEOUTGOING 回调）。

## 状态同步

- `rogue_hud.state`：小表（波次/击杀/时间/命数/词条/攻速/移速等），每秒一次。
- `rogue_hud.build`：**只在构筑变化（含任务进度）时**才 `SetTableValue`，内容 `{signature, upgrades[]}`；HUD 用 signature 缓存重建左侧列表与结算构筑。
- 握手：HUD 订阅完所有事件后发 `rogue_client_ready` → server 回 `publishState/publishBuild(true)/sendOffer/codex`。**不再每 2 秒轮询重发 offer。**
- 重连/热重载后 HUD 重新加载会再次握手，所以不会丢当前 offer。

## 反馈

- 伤害飘字：`entity_hurt` 里 attacker=hero 的伤害按 tick 合并（同目标加和），发 `rogue_popup`（世界坐标/数值/是否暴击），HUD 用 `Game.WorldToScreenX/Y` 定位，0.55s 后删除。暴击来自 `modifier_rogue_crit` 记录的 `lastCritTarget`。最多 48 条/tick。
- 暴击：`Hero_Sniper.HeadShot` 音效（split 上下文不重新掷骰/不播放）。选卡：`Hero_Sniper.TakeAim.Cast`。Boss 死亡：ScreenShake。
- 规则按钮 = 本文件的精简版；图鉴按钮 = server 的 `buildCodex()` 全量 21 条。
- 结算面板：除存活/波次/击杀/等级外，显示本局难度、本局构筑每一行（含任务进度）与本局词条。

## 工程约定

- 数值只写在 `upgrade_values.ts` 的 `upgradeNumbers(id,lvl)`，文案模板里只允许 `{placeholder}`。`tests/upgrades.test.cjs` 会断言「模板内没有硬编码数字 / 没有没被替换的 {占位} / 效果字符串非空」。
- 纯逻辑（draft / rng / run_events / attack_context / upgrade_values / wave_table / difficulty / shop_roll / shop_meta）不引用 Dota 全局；`npm test` 用 tsc 编到 `tests/.build` 后 Node 跑。
- 选择/抽取的随机数走 `GameMode.rng`（Lehmer），seed 在 `[roguelike] run started seed=...` / `run restarted seed=...` 打印，方便复现。
- 新文件：`roguelike/{upgrade_values,draft,rng,run_events,attack_context}.ts`；`tests/*`；`docs/rules.md`。

## Hero / Contract / Dash（Session 59）

- **开局**：难度 → 英雄（狙击手远程 / 剑圣近战 / 幻影刺客近战）→ 流派（狙击手 3 / 剑圣 3 / 幻影刺客 4，送 1 件初始装备）→ 本局契约（3 选 1，纯正面规则改变）。
- **剑圣基础强化**：最大生命 +250、攻击 +20、护甲 +4、回血 +4/秒、普攻吸血 12%；技能自动学习顺序 `blade_fury → blade_dance → blade_fury → healing_ward → blade_fury → omni_slash …`。
- **独特强化**：
  - `unique_whirlwind` 剑刃风暴：每 5 次普通攻击触发一次持续 2.5s 的旋风，每 0.4s 对 320 范围敌人造成 `dps × 0.4` 魔法伤害（Lv1 50/s，每级 +32/s，Lv5 ×1.5），期间 +15% 移速。
  - `unique_blood_slash` 饮血斩：每 4 次普通攻击对目标造成攻击力 `120% + 25%×(L-1)` 物理伤害、对 300 范围其他敌人造成 60% 溅射，并回复总伤害的 `35% + 5%×(L-1)`。均受触发专精加成、不会由分裂箭触发。
- **契约**：嗜血（每次击杀回复 2% 最大生命，英雄精英/Boss 15%）；铁壁（最大生命 +15%，每清完一波额外回复 12%）；黄金（每次击杀 +4 金币，刷新 120→60）。
- **闪避**：瞬间远离最近 900 码内敌人 380 码（无敌人则沿朝向），0.5 秒内承受伤害 -60%，冷却 6 秒；选卡/暂停期间不可用。
- **掉落保护**：阵亡复活后按记录恢复所有常驻 modifier（原生 RespawnHero 会清空它们）。

## 幻影刺客（Session 60）

- **英雄**：`npc_dota_hero_phantom_assassin`，近战；基础强化 `modifier_rogue_base_assassin`：最大生命 +180、攻击 +16、护甲 +3、回血 +4/秒、闪避 +8%。
- **技能顺序**：`immaterial`（Dota 当前版本的 4 级被动闪避 30/40/50/50%，不是 1 级主动 `blur`）→ `stifling_dagger` → `immaterial` → `phantom_strike` → `immaterial` → `coup_de_grace` → `immaterial` → 匕首补满 → 突袭补满；15–17 级天赋，18 级大招三级。
- **四个流派（全部纯正面）**：
  - 撒币飞刀 / `unique_pa_dagger` 撒币匕首：每 1.2/1.05/0.95/0.85/0.7 秒自动向 900 码内最近 1/1/2/2/3 个敌人掷匕首，每把 75/87/99/111/138% 攻击力物理伤害，命中掉 1 金（Lv5 2 金）。
  - 暗影突袭 / `unique_pa_ambush` 瞬影突袭：每 4 次普攻瞬移 900 码内最远敌人，造成 110/135/160/185/210% 攻击力物理伤害，3 秒 +40/50/60/70/80 攻速；击杀刷新计数。
  - 魅影硬刚 / `unique_pa_brawl` 魅影横扫：闪避 +10/14/18/22/30%，最大生命 +90/180/270/360/450；每 1.2 秒对 350 范围造成 40/50/60/70/80% 攻击力物理伤害并回复总伤害的 25/30/35/40/45%。
  - 玻璃大炮 / `unique_pa_glass` 毁灭炮击：所有伤害 +12/24/36/48/75%，攻速 +12/24/36/48/75；每 3 次普攻额外造成 30/45/60/75/90% 攻击力物理伤害，并对 300 范围敌人造成 50% 溅射。**无任何负面效果**。
- **暂停保护**：`modifier_rogue_u_pa_dagger` 与 `modifier_rogue_u_pa_brawl` 的周期触发在 `offering / openingPending / extraShopOpen` 期间直接跳过，不会在选卡/商店时白嫖伤害或金币。

## 神话进阶装备（Session 66，4 件纯正面神装）

- **配方卡保底**：4 件神装不在随机货架池。当背包 0..5 格同时凑齐某配方全部组件时，下一波/刷新后的货架会把最贵的一张未售普通卡替换成金色【可合成】卡（不重复注入）；刚买组件凑齐时立刻补进货架。已持有同名神装时不再出该配方卡。
- **合成**：点【可合成】卡消耗全部组件 + 手续费，结果占 1 格（2→1，6 格满包也能合）；组件不齐不扣费；结果落槽 ≥6 时回滚组件。
- **配方与价格（结果目录价 = 组件原价 + 手续费，原价回收不亏）**：
  - 三叉戟 6600 = 散夜对剑 4000 + 慧光 2000 + 600。
  - 日冕辉耀 8900 = 辉耀 4700 + 圣者遗物 3400 + 800。
  - 狂战斧·血怒 7100 = 狂战斧 3900 + 回音战刃 2700 + 500。
  - 星陨巨炮 8400 = 大炮 5200 + 水晶剑 2000 + 1200。
- **Dota 自动合成坑**：实测 `sange + yasha → sange_and_yasha`、`relic + demon_edge → rapier`，所以三叉戟用「散夜对剑 + 慧光」，血怒用「狂战斧 + 回音战刃」，避免跨组件被引擎抢吃。
- **效果（全纯正面）**：
  - 三叉戟：全属性 +20、攻速 +35、移速 +12%、技能伤害 +25%；每第 5 次普攻对目标 500 范围造成 300 物理 + 300 魔法。
  - 日冕辉耀：攻击 +100、闪避 +20%；每秒对 900 范围敌人 100 魔法；每 8 秒进入 3 秒日蚀（每秒 200 魔法并回复 2% 最大生命）。
  - 狂战斧·血怒：攻击 +85、回血 +15/秒；普攻对目标 800 范围造成 85% 顺劈（主目标不重复）；每第 4 次普攻对 650 范围造成 180 物理并回复 8% 最大生命。
  - 星陨巨炮：攻击 +120、35% 概率 350% 暴击；暴击时对目标 450 范围其他敌人造成 60% 物理溅射。
- **实现位置**：`roguelike/recipes.ts`（`MYTHIC_RECIPES` / `injectRecipeCards` / `eligibleMythicRecipes`）、`gamemode.ts`（`rollShopStockNow` / `refreshRecipeCardsInStock` / `onExtraBuy` / `craftMythicItem`）、`items/rogue_custom_items.ts`、`modifiers/rogue_modifiers.ts`、`hud.ts` + `hud.css`（金边合成卡、`SetScaling("stretch-to-fit-preserve-aspect")` 等比图标）。
