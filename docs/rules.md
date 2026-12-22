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

- 每清完一波给 1 次三选一（**不暂停**）；同时只显示一张草稿，其余按 `pendingOffers` / `pendingBossRewards` 排队。
- 开局：固定从 3 个「独特」强化（散弹 / 暗杀 / 分裂箭）里选 1。（不能重抽。）
- 普通池：所有未满级的强化（21 个 = 17 普通 + 3 独特 + 范围处决）。**品质现在真的参与权重**：
  - 普通 = 5，稀有 = 3，史诗 = 2（`RARITY_WEIGHTS`）；`unique` 标记的强化进普通池后权重 ×0.6。
  - `rarity` 同时决定卡框颜色（0 普通银、1 稀有蓝、2 史诗紫）。
- 重抽：每局默认 1 次免费，**命运宠儿** 词条再 +1；之后每次 100 金。只能重抽 `upgrade` 或 `boss` 草稿；开局限定不能重抽。重抽不换 `draftKind`，也不会动 `upgradeLevels`。
- 高稀有度不一定更好；只是更稀有。

## 新强化（Session 50）

| id | 名称 | 类型 | 规则 |
|---|---|---|---|
| `focus` | 连击专注 | 叠层 / 普通攻击 | 连续普通攻击同一目标，每次 +1 层，最多 8 层；每层当次伤害额外 +2%×等级。换目标或 3 秒未命中清空。分裂箭不叠层。 |
| `last_stand` | 背水一战 | 条件 / 生存 | 生命 < 40%：攻速 +10×等级，承受伤害 -(10 + 2×等级)%。 |
| `hunter_quest` | 猎杀本能 | 任务 / 成长 | 获得后累计击杀 30 个敌人：攻击 +30、攻速 +20，并立刻回复 15% 最大生命。进度显示在左侧列表。 |
| `proc_mastery` | 触发专精 | 触发类 | 触发类伤害 +20%/级（最高 +100%）。 |
| `crit_convert` | 暴击转化 | 转化 | 每 1% 暴击率，额外 +1% 暴击伤害/级（Lv5 → 每 1% 暴击率 +2%）；由「致命」提供暴击率。 |

## 每局环境词条（`run_events.ts`，10 条，等权 + 权重）

| id | 名称 | 效果 |
|---|---|---|
| omen_titan | 泰坦之握 | 攻击力 +25，攻击速度 -15 |
| omen_glass | 玻璃大炮 | 造成伤害 +30%，承受伤害 +20% |
| omen_wind | 风行 | 攻击速度 +20，移动速度 +40 |
| omen_vampire | 血之渴望 | 攻击吸血 +8%，护甲 -4 |
| omen_unyielding | 不屈 | 生命回复 +8/秒，护甲 +5 |
| omen_greed | 拾金者 | 每次击杀 +3 金币，击杀 Boss 额外 +50 金币 |
| omen_feast | 盛宴 | 每清完一波回复 12% 最大生命 |
| omen_destiny | 命运宠儿 | 本局额外 +1 次免费重抽 |
| omen_horde | 兽潮 | 每波敌人数量 +20% |
| omen_eagle | 鹰眼 | 攻击距离 +120，攻击速度 -10 |

- 每局开局（StartGame / OnRestart）用同一 `Rng` 权重随机抽 1 条，写进顶部 OmenLabel 和结算面板。
- 属性类由 `modifier_rogue_omen`（params）提供；规则类由 GameMode 读 `runOmen`（killGold/bossKillGold/waveHealPct/extraReroll/hordePct）。

## 波次、Boss 与敌人原型（Session 57，`wave_table.ts`）

- 波次表的唯一来源：`src/vscripts/roguelike/wave_table.ts`。1–20 波是显式批次表（每批 `at` 秒 / `unit` / `count` / 可选 `hpPct` `dmgPct` `gold` `arch` `stackDelta`），总量仍等于旧的 `10 + 5×波次`（W1 15 → W20 110）；21 波起为程序化无尽波（总量 `110 + (波次-20)×8`，每 5 波额外 +10% 批次强度）。
- 词条 `omen_horde`：每批数量 ×1.2 四舍五入、至少 1 只；不修改源表。
- Boss：每 5 波一个英雄 Boss（`HERO_BOSSES` 轮换，`bossTierFor(wave)` 决定档位）。
  - 普通 Boss（W5/15/25…）：模型 ×1.9，额外 +8 层，1 次 Boss 掉落草稿。
  - 小 Boss（W10/30/50…）：模型 ×2.1，额外 +12 层，击杀 +150 金，1 次草稿。
  - 总 Boss（W20/40/60…）：模型 ×2.35，额外 +18 层，击杀 +300 金，**2 次**草稿。
- 英雄精英（18 个，每波 1–4 个）不再占波次配额，在波次开始的第一个 tick 出场。波次结束条件：所有批次已放出 + 精英已全部出场 + 场上敌人清空。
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
- 结算面板：除存活/波次/击杀/等级外，显示本局构筑每一行（含任务进度）与本局词条。

## 工程约定

- 数值只写在 `upgrade_values.ts` 的 `upgradeNumbers(id,lvl)`，文案模板里只允许 `{placeholder}`。`tests/upgrades.test.cjs` 会断言「模板内没有硬编码数字 / 没有没被替换的 {占位} / 效果字符串非空」。
- 纯逻辑（draft / rng / run_events / attack_context / upgrade_values / wave_table）不引用 Dota 全局；`npm test` 用 tsc 编到 `tests/.build` 后 Node 跑。
- 选择/抽取的随机数走 `GameMode.rng`（Lehmer），seed 在 `[roguelike] run started seed=...` / `run restarted seed=...` 打印，方便复现。
- 新文件：`roguelike/{upgrade_values,draft,rng,run_events,attack_context}.ts`；`tests/*`；`docs/rules.md`。
