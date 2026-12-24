/**
 * Roguelike upgrade catalogue.
 *
 * Numbers live ONLY in upgrade_values.ts.  This file owns identity, text
 * templates, tags, rarity and which modifier implements the upgrade.
 * Both the text renderer and the modifiers read the same upgradeNumbers().
 */

import { MAX_UPGRADE_LEVEL, upgradeNumbers } from "./upgrade_values";

export { MAX_UPGRADE_LEVEL };

export interface UpgradeDef {
    id: string;
    name: string;
    /** Description template with {placeholders} filled from upgradeNumbers(). */
    descTemplate: string;
    maxLevel: number;
    /** 0 = common / 1 = rare / 2 = epic. Drives offer weight AND border colour. */
    rarity: number;
    modifier: string;
    /** Panorama icon path (s2r://…) shown in the HUD list / offer cards. */
    icon: string;
    /** Unique opening-draft candidates. */
    unique?: boolean;
    /** Hero restriction ("sniper" / "juggernaut"); undefined = every hero. */
    hero?: string;
    /** Keyword chips shown on the offer card (e.g. 触发 / 叠层 / 任务). */
    tags: string[];
}

/** Level 1 common weight; higher rarity is rarer (5 : 3 : 2). */
export const RARITY_WEIGHTS = [5, 3, 2];

export const UPGRADES: UpgradeDef[] = [
    {
        id: "damage",
        icon: "s2r://panorama/images/items/broadsword_png.vtex",
        name: "巨力",
        descTemplate: "攻击力 +{per}/级。满级进化：再 +{evoBonus} 攻击力。",
        maxLevel: MAX_UPGRADE_LEVEL,
        rarity: 0,
        modifier: "modifier_rogue_damage",
        tags: ["攻击", "数值"],
    },
    {
        id: "attackspeed",
        icon: "s2r://panorama/images/spellicons/furbolg_enrage_attack_speed_png.vtex",
        name: "迅捷",
        descTemplate: "攻击速度 +{per}/级。满级进化：再 +{evoBonus} 攻击速度，并突破攻速上限。",
        maxLevel: MAX_UPGRADE_LEVEL,
        rarity: 0,
        modifier: "modifier_rogue_attackspeed",
        tags: ["攻速", "数值"],
    },
    {
        id: "movespeed",
        icon: "s2r://panorama/images/items/boots_png.vtex",
        name: "疾风",
        descTemplate: "移动速度 +{per}/级。满级进化：再 +{evoBonus} 移动速度，并突破移速上限。",
        maxLevel: MAX_UPGRADE_LEVEL,
        rarity: 0,
        modifier: "modifier_rogue_movespeed",
        tags: ["移速", "数值"],
    },
    {
        id: "health",
        icon: "s2r://panorama/images/spellicons/magnus_strength_of_joelrak_png.vtex",
        name: "体魄",
        descTemplate: "最大生命 +{per}/级。满级进化：额外获得 +{evoRegen} 生命回复/秒。",
        maxLevel: MAX_UPGRADE_LEVEL,
        rarity: 0,
        modifier: "modifier_rogue_health",
        tags: ["生存", "数值"],
    },
    {
        id: "regen",
        icon: "s2r://panorama/images/spellicons/health_regen_png.vtex",
        name: "再生",
        descTemplate: "生命回复 +{per}/秒/级。满级进化：再 +{evoBonus} 生命回复/秒。",
        maxLevel: MAX_UPGRADE_LEVEL,
        rarity: 1,
        modifier: "modifier_rogue_regen",
        tags: ["生存", "数值"],
    },
    {
        id: "armor",
        icon: "s2r://panorama/images/spellicons/shredder_reactive_armor_png.vtex",
        name: "铁甲",
        descTemplate: "护甲 +{per}/级。满级进化：再 +{evoBonus} 护甲与 +{evoMagicResist}% 魔法抗性。",
        maxLevel: MAX_UPGRADE_LEVEL,
        rarity: 1,
        modifier: "modifier_rogue_armor",
        tags: ["生存", "数值"],
    },
    {
        id: "range",
        icon: "s2r://panorama/images/spellicons/sniper_take_aim_png.vtex",
        name: "鹰眼",
        descTemplate: "攻击距离 +{per}/级。满级进化：再 +{evoBonus} 攻击距离。",
        maxLevel: MAX_UPGRADE_LEVEL,
        rarity: 1,
        modifier: "modifier_rogue_range",
        hero: "sniper",
        tags: ["射程", "数值"],
    },
    {
        id: "crit",
        icon: "s2r://panorama/images/spellicons/giant_wolf_critical_strike_png.vtex",
        name: "致命",
        descTemplate: "暴击率 +{per}%/级（{baseMultPct}% 伤害）。满级进化：暴击伤害提升至 {evoMultPct}%。",
        maxLevel: MAX_UPGRADE_LEVEL,
        rarity: 1,
        modifier: "modifier_rogue_crit",
        tags: ["暴击", "数值"],
    },
    {
        id: "lifesteal",
        icon: "s2r://panorama/images/spellicons/leoric_lifesteal_aura_png.vtex",
        name: "嗜血",
        descTemplate: "攻击吸血 +{per}%/级。满级进化：再 +{evoBonus}% 吸血，每次攻击额外回复 {evoHealPct}% 最大生命。",
        maxLevel: MAX_UPGRADE_LEVEL,
        rarity: 2,
        modifier: "modifier_rogue_lifesteal",
        tags: ["吸血", "数值"],
    },
    {
        id: "splash",
        icon: "s2r://panorama/images/spellicons/dragon_knight_splash_png.vtex",
        name: "分裂",
        descTemplate: "攻击对目标周围造成 {per}% 溅射伤害（范围 {baseRadius}）/级。满级进化：范围 {evoRadius}，溅射再 +{evoBonus}%。",
        maxLevel: MAX_UPGRADE_LEVEL,
        rarity: 2,
        modifier: "modifier_rogue_splash",
        tags: ["溅射", "触发"],
    },
    {
        id: "chain",
        icon: "s2r://panorama/images/spellicons/harpy_storm_chain_lightning_png.vtex",
        name: "连锁闪电",
        descTemplate: "每 {interval} 次攻击向 {jumps} 个敌人释放闪电，造成 {damage} 魔法伤害。满级：{maxJumps} 个目标、伤害 ×{evoMult}。",
        maxLevel: MAX_UPGRADE_LEVEL,
        rarity: 2,
        modifier: "modifier_rogue_chain",
        tags: ["闪电", "触发"],
    },
    {
        id: "burn",
        icon: "s2r://panorama/images/spellicons/clinkz_burning_barrage_png.vtex",
        name: "灼烧",
        descTemplate: "攻击点燃目标 {duration} 秒，每秒 {dps} 魔法伤害。",
        maxLevel: MAX_UPGRADE_LEVEL,
        rarity: 2,
        modifier: "modifier_rogue_burn",
        tags: ["灼烧", "触发"],
    },
    // --- Unique opening-draft upgrades (pick ONE at the start of a run) ---
    {
        id: "unique_shrapnel",
        icon: "s2r://panorama/images/spellicons/sniper_shrapnel_png.vtex",
        name: "散弹",
        descTemplate: "独特强化：攻击有 {chance}% 概率在目标处降下榴霰弹。伤害 {dmgMult}×、范围 {radiusMult}×，数值跟随【榴霰弹】技能等级（未学={baseLevel}级的一半）。",
        maxLevel: MAX_UPGRADE_LEVEL,
        rarity: 2,
        modifier: "modifier_rogue_u_shrapnel",
        unique: true,
        hero: "sniper",
        tags: ["独特", "触发", "范围"],
    },
    {
        id: "unique_assassinate",
        icon: "s2r://panorama/images/spellicons/sniper_assassinate_png.vtex",
        name: "暗杀",
        descTemplate: "独特强化：攻击有 {chance}% 概率触发暗杀，伤害 {dmgMult}×（跟随【暗杀】技能等级，未学={baseLevel}级的一半）。",
        maxLevel: MAX_UPGRADE_LEVEL,
        rarity: 2,
        modifier: "modifier_rogue_u_assassinate",
        unique: true,
        hero: "sniper",
        tags: ["独特", "触发", "追踪弹"],
    },
    {
        id: "unique_split",
        icon: "s2r://panorama/images/spellicons/medusa_split_shot_png.vtex",
        name: "分裂箭",
        descTemplate: "独特强化：每次攻击同时射向目标附近另外 {targets} 个敌人，造成 {factorPct}% 伤害（每升 {tierSize} 级多 {tierTargets} 个目标）。",
        maxLevel: MAX_UPGRADE_LEVEL,
        rarity: 2,
        modifier: "modifier_rogue_u_split",
        unique: true,
        tags: ["独特", "分裂", "触发"],
    },
    {
        id: "unique_whirlwind",
        icon: "s2r://panorama/images/spellicons/juggernaut_blade_fury_png.vtex",
        name: "剑刃风暴",
        descTemplate: "独特强化：每 {interval} 次普通攻击触发一次剑刃风暴，持续 {duration} 秒，每秒对周围 {radius} 范围造成 {dps} 魔法伤害，并临时获得 +{msPct}% 移动速度。",
        maxLevel: MAX_UPGRADE_LEVEL,
        rarity: 2,
        modifier: "modifier_rogue_u_whirlwind",
        unique: true,
        hero: "juggernaut",
        tags: ["独特", "范围", "触发", "旋风"],
    },
    {
        id: "unique_blood_slash",
        icon: "s2r://panorama/images/spellicons/juggernaut_blade_dance_png.vtex",
        name: "饮血斩",
        descTemplate: "独特强化：每 {interval} 次普通攻击释放饮血斩，对目标及周围 {radius} 范围敌人造成攻击力 {bonusPct}% 的物理伤害，并回复造成伤害的 {healPct}%。",
        maxLevel: MAX_UPGRADE_LEVEL,
        rarity: 2,
        modifier: "modifier_rogue_u_blood_slash",
        unique: true,
        hero: "juggernaut",
        tags: ["独特", "爆发", "续航", "触发"],
    },
    {
        id: "unique_pa_dagger",
        icon: "s2r://panorama/images/spellicons/phantom_assassin_stifling_dagger_png.vtex",
        name: "撒币匕首",
        descTemplate: "独特强化：每 {interval} 秒自动向 {range} 码内最近的至多 {daggers} 个敌人投掷窒息匕首，每把造成攻击力 {atkPct}% 的物理伤害，每次命中掉落 {goldPerHit} 金币。满级投掷数提升、掉金翻倍。",
        maxLevel: MAX_UPGRADE_LEVEL,
        rarity: 2,
        modifier: "modifier_rogue_u_pa_dagger",
        unique: true,
        hero: "phantom_assassin",
        tags: ["独特", "触发", "匕首", "经济"],
    },
    {
        id: "unique_pa_ambush",
        icon: "s2r://panorama/images/spellicons/phantom_assassin_phantom_strike_png.vtex",
        name: "瞬影突袭",
        descTemplate: "独特强化：每 {interval} 次普攻瞬移到 {range} 码内最远的敌人身边发动突袭，造成攻击力 {atkPct}% 的物理伤害，并在 {asDuration} 秒内获得 +{asBonus} 攻击速度；突袭击杀会立刻刷新。",
        maxLevel: MAX_UPGRADE_LEVEL,
        rarity: 2,
        modifier: "modifier_rogue_u_pa_ambush",
        unique: true,
        hero: "phantom_assassin",
        tags: ["独特", "触发", "突袭", "机动"],
    },
    {
        id: "unique_pa_brawl",
        icon: "s2r://panorama/images/spellicons/phantom_assassin_blur_png.vtex",
        name: "魅影横扫",
        descTemplate: "独特强化：闪避 +{evasionPct}%，最大生命 +{hpBonus}；每 {interval} 秒横扫周围 {radius} 范围敌人，造成攻击力 {atkPct}% 的物理伤害并回复所造成伤害的 {healPct}%。",
        maxLevel: MAX_UPGRADE_LEVEL,
        rarity: 2,
        modifier: "modifier_rogue_u_pa_brawl",
        unique: true,
        hero: "phantom_assassin",
        tags: ["独特", "闪避", "生存", "范围"],
    },
    {
        id: "unique_pa_glass",
        icon: "s2r://panorama/images/spellicons/phantom_assassin_coup_de_grace_png.vtex",
        name: "毁灭炮击",
        descTemplate: "独特强化：所有伤害 +{dmgPct}%，攻击速度 +{asBonus}；每 {interval} 次普攻额外造成攻击力 {procPct}% 的物理伤害，并对周围 {radius} 范围敌人造成 {splashPct}% 溅射。纯正面增益，没有任何负面代价。",
        maxLevel: MAX_UPGRADE_LEVEL,
        rarity: 2,
        modifier: "modifier_rogue_u_pa_glass",
        unique: true,
        hero: "phantom_assassin",
        tags: ["独特", "暴击", "爆发", "范围"],
    },
    {
        id: "assassinate_aoe",
        icon: "s2r://panorama/images/spellicons/sniper_assassinate_png.vtex",
        name: "范围处决",
        descTemplate: "暗杀爆炸：被【暗杀】命中的敌人周围 {radius} 码内的其它敌人也受到同等伤害。对自带的【暗杀】技能和独特强化的被动暗杀都生效。",
        maxLevel: 1,
        rarity: 2,
        modifier: "modifier_rogue_assassinate_aoe",
        hero: "sniper",
        tags: ["暗杀", "范围"],
    },
    // --- Session 50: mechanic-first upgrades ---
    {
        id: "focus",
        icon: "s2r://panorama/images/spellicons/sniper_concussive_grenade_png.vtex",
        name: "连击专注",
        descTemplate: "连续命中同一目标时，每次命中叠一层（最多 {maxStacks} 层），每层使当次伤害额外 +{perStackPct}%。换目标或 {window} 秒未命中清空；只有普通攻击叠层。",
        maxLevel: MAX_UPGRADE_LEVEL,
        rarity: 1,
        modifier: "modifier_rogue_focus",
        tags: ["叠层", "普通攻击", "条件"],
    },
    {
        id: "last_stand",
        icon: "s2r://panorama/images/spellicons/medusa_split_shot_png.vtex",
        name: "背水一战",
        descTemplate: "生命低于 {thresholdPct}% 时：攻击速度 +{asBonus}，承受伤害 -{drPct}%。",
        maxLevel: MAX_UPGRADE_LEVEL,
        rarity: 1,
        modifier: "modifier_rogue_last_stand",
        tags: ["条件", "生存"],
    },
    {
        id: "hunter_quest",
        icon: "s2r://panorama/images/spellicons/sniper_assassinate_png.vtex",
        name: "猎杀本能",
        descTemplate: "任务：从获得起累计击杀 {questTarget} 个敌人。完成后：攻击力 +{rewardDamage}、攻击速度 +{rewardAttackSpeed}，并立刻回复 {rewardHealPct}% 最大生命。",
        maxLevel: 1,
        rarity: 2,
        modifier: "modifier_rogue_hunter_quest",
        tags: ["任务", "成长"],
    },
    {
        id: "proc_mastery",
        icon: "s2r://panorama/images/spellicons/harpy_storm_chain_lightning_png.vtex",
        name: "触发专精",
        descTemplate: "所有由强化触发的额外伤害（溅射、连锁闪电、灼烧、榴霰弹、暗杀等）+{bonusPct}%。",
        maxLevel: MAX_UPGRADE_LEVEL,
        rarity: 2,
        modifier: "modifier_rogue_proc_mastery",
        tags: ["触发", "专精"],
    },
    {
        id: "crit_convert",
        icon: "s2r://panorama/images/spellicons/giant_wolf_critical_strike_png.vtex",
        name: "暴击转化",
        descTemplate: "每 {chanceUnit}% 暴击率，额外提供 +{perChancePct}% 暴击伤害（由「致命」提供暴击率）。",
        maxLevel: MAX_UPGRADE_LEVEL,
        rarity: 1,
        modifier: "modifier_rogue_crit_convert",
        tags: ["转化", "暴击"],
    },
];

export function findUpgrade(id: string): UpgradeDef | undefined {
    for (const def of UPGRADES) {
        if (def.id === id) return def;
    }
    return undefined;
}

/** Fill {key} tokens without using JS regex replace (TSTL-friendly). */
function renderTemplate(template: string, values: Record<string, number>): string {
    let out = "";
    let rest = template;
    let open = rest.indexOf("{");
    while (open >= 0) {
        out += rest.substring(0, open);
        const close = rest.indexOf("}", open + 1);
        if (close < 0) {
            rest = rest.substring(open);
            break;
        }
        const key = rest.substring(open + 1, close);
        const value = values[key];
        out += value === undefined ? "{" + key + "}" : fmt(value);
        rest = rest.substring(close + 1);
        open = rest.indexOf("{");
    }
    return out + rest;
}

function fmt(n: number): string {
    return "" + Math.round(n * 100) / 100;
}

/** Full description for a specific level, every number from upgradeNumbers(). */
export function upgradeDesc(id: string, lvl: number): string {
    const def = findUpgrade(id);
    if (!def) return "";
    return renderTemplate(def.descTemplate, upgradeNumbers(id, lvl));
}

/** Human-readable summary of the CURRENT effect at a given level. */
export function upgradeEffectText(id: string, lvl: number): string {
    if (lvl <= 0) return "";
    const v = upgradeNumbers(id, lvl);
    const evolved = lvl >= MAX_UPGRADE_LEVEL;
    switch (id) {
        case "damage":
            return "攻击 +" + fmt(v.amount);
        case "attackspeed":
            return "攻速 +" + fmt(v.amount) + (evolved ? " · 破上限" : "");
        case "movespeed":
            return "移速 +" + fmt(v.amount) + (evolved ? " · 破上限" : "");
        case "health":
            return "生命 +" + fmt(v.amount) + (v.evoRegen > 0 ? " · 回血+" + fmt(v.evoRegen) + "/s" : "");
        case "regen":
            return "回血 +" + fmt(v.amount) + "/s";
        case "armor":
            return "护甲 +" + fmt(v.amount) + (v.evoMagicResist > 0 ? " · 魔抗+" + fmt(v.evoMagicResist) + "%" : "");
        case "range":
            return "射程 +" + fmt(v.amount);
        case "crit":
            return "暴击 " + fmt(v.chance) + "% · ×" + fmt(v.multPct) + "%";
        case "lifesteal":
            return "吸血 " + fmt(v.pct) + "%" + (v.evoHealPct > 0 ? " · 击回" + fmt(v.evoHealPct) + "%" : "");
        case "splash":
            return "溅射 " + fmt(v.pct) + "% · " + fmt(v.radius) + " 范围";
        case "chain":
            return "每" + fmt(v.interval) + "击 电" + fmt(v.jumps) + "个 · " + fmt(v.damage) + "伤";
        case "burn":
            return "点燃 " + fmt(v.duration) + "s · " + fmt(v.dps) + "/s";
        case "unique_shrapnel":
            return "触发 " + fmt(v.chance) + "% · 伤×" + fmt(v.dmgMult) + " · 范围×" + fmt(v.radiusMult);
        case "unique_assassinate":
            return "触发 " + fmt(v.chance) + "% · 伤×" + fmt(v.dmgMult);
        case "unique_split":
            return "分裂 " + fmt(v.targets) + "个 · " + fmt(v.factorPct) + "%伤";
        case "unique_whirlwind":
            return "每" + fmt(v.interval) + "击 旋风 " + fmt(v.duration) + "s · " + fmt(v.dps) + "/s";
        case "unique_blood_slash":
            return "每" + fmt(v.interval) + "击 饮血斩 " + fmt(v.bonusPct) + "% · 回复" + fmt(v.healPct) + "%";
        case "unique_pa_dagger":
            return "每" + fmt(v.interval) + "s " + fmt(v.daggers) + "把匕首 · " + fmt(v.atkPct) + "%伤 · 掉" + fmt(v.goldPerHit) + "金";
        case "unique_pa_ambush":
            return "每" + fmt(v.interval) + "击 突袭 " + fmt(v.atkPct) + "% · 攻速+" + fmt(v.asBonus);
        case "unique_pa_brawl":
            return "闪避+" + fmt(v.evasionPct) + "% · 生命+" + fmt(v.hpBonus) + " · 横扫" + fmt(v.atkPct) + "%";
        case "unique_pa_glass":
            return "伤害+" + fmt(v.dmgPct) + "% · 攻速+" + fmt(v.asBonus) + " · 每" + fmt(v.interval) + "击炮击";
        case "assassinate_aoe":
            return "暗杀范围化 · " + fmt(v.radius) + " 半径 · 同等伤害";
        case "focus":
            return "连击 +" + fmt(v.perStackPct) + "%/层 · 最多 " + fmt(v.maxStacks) + " 层";
        case "last_stand":
            return "生命<" + fmt(v.thresholdPct) + "%：攻速 +" + fmt(v.asBonus) + " · 减伤 " + fmt(v.drPct) + "%";
        case "hunter_quest":
            return "任务 " + fmt(v.questTarget) + " 杀 → 攻+" + fmt(v.rewardDamage) + " 攻速+" + fmt(v.rewardAttackSpeed);
        case "proc_mastery":
            return "触发伤害 +" + fmt(v.bonusPct) + "%";
        case "crit_convert":
            return "每 1% 暴击率 → +" + fmt(v.perChancePct) + "% 暴击伤害";
    }
    return "";
}

/** All upgrade texts for the in-game codex (server -> client). */
export interface RogueCodexEntry {
    id: string;
    name: string;
    desc: string;
    icon: string;
    rarity: number;
    tags: string[];
    maxLevel: number;
}

export function buildCodex(): RogueCodexEntry[] {
    const out: RogueCodexEntry[] = [];
    for (const def of UPGRADES) {
        out.push({
            id: def.id,
            name: def.name,
            // Codex header says 最高 LvN, so show the full max-level numbers.
            desc: upgradeDesc(def.id, def.maxLevel),
            icon: def.icon,
            rarity: def.rarity,
            tags: def.tags,
            maxLevel: def.maxLevel,
        });
    }
    return out;
}
