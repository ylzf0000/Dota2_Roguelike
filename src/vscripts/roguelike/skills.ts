/**
 * Random skill system (pure data + offer logic, no Dota globals).
 *
 * Rules locked with the player:
 *  - A run starts with ZERO hero abilities; skills are rolled from the supply draft.
 *  - 36 skills in v1: 12 signature skills (4 per hero) + 24 cross-hero picks.
 *  - Signature skills have 3x weight in the skill pool.
 *  - 4 skill slots, max skill level 4; duplicate rolls upgrade, full slots can replace.
 *  - Every 3-card offer has at most 2 skill cards and at least 1 normal upgrade card.
 *  - Wave 1 guarantees one skill card; 2 consecutive skill-less offers force one.
 */
import { RandomSource, rollUpgradeOffer } from "./draft";
import { UpgradeDef } from "./upgrades";

export type SkillKind = "active" | "passive";
export type SkillTarget = "none" | "point" | "target";

export interface SkillDef {
    id: string;
    /** Native Dota ability key added to the hero at runtime. */
    abilityName: string;
    name: string;
    desc: string;
    icon: string;
    kind: SkillKind;
    /** Only used for active skills: how the player aims it in the native ability bar. */
    target?: SkillTarget;
    /** Hero id for signature ("本命") skills; undefined for cross-hero skills. */
    hero?: string;
    /** 0 common / 1 rare / 2 epic — border colour + light card weighting. */
    rarity: number;
    tags: string[];
}

export const MAX_SKILL_LEVEL = 4;
export const MAX_SKILL_SLOTS = 4;
export const MAX_SKILL_CARDS_PER_OFFER = 2;
export const SIGNATURE_SKILL_WEIGHT = 3;

function spellIcon(abilityName: string): string {
    return "s2r://panorama/images/spellicons/" + abilityName + "_png.vtex";
}

function skill(def: Omit<SkillDef, "icon" | "id">): SkillDef {
    return {
        id: "skill_" + def.abilityName,
        icon: spellIcon(def.abilityName),
        ...def,
    };
}

export const SKILLS: SkillDef[] = [
    // ------------------------------------------------------------------
    // Signature skills — 12 (4 per hero), weight x3 for their own hero
    // ------------------------------------------------------------------
    skill({
        abilityName: "sniper_shrapnel",
        name: "榴霰弹",
        desc: "朝目标区域倾泻榴霰弹，持续造成范围伤害并减速敌人。",
        kind: "active",
        target: "point",
        hero: "sniper",
        rarity: 1,
        tags: ["主动", "范围", "持续伤害"],
    }),
    skill({
        abilityName: "sniper_headshot",
        name: "爆头",
        desc: "普通攻击有概率造成额外伤害并短暂减速目标。",
        kind: "passive",
        hero: "sniper",
        rarity: 0,
        tags: ["被动", "攻击触发"],
    }),
    skill({
        abilityName: "sniper_take_aim",
        name: "瞄准",
        desc: "被动提升攻击距离。",
        kind: "passive",
        hero: "sniper",
        rarity: 0,
        tags: ["被动", "射程"],
    }),
    skill({
        abilityName: "sniper_assassinate",
        name: "暗杀",
        desc: "瞄准指定敌人射出致命一击，造成高额单体伤害。",
        kind: "active",
        target: "target",
        hero: "sniper",
        rarity: 2,
        tags: ["主动", "爆发", "单体"],
    }),

    skill({
        abilityName: "juggernaut_blade_fury",
        name: "剑刃风暴",
        desc: "化作剑刃旋风，对周围敌人持续造成伤害。",
        kind: "active",
        target: "none",
        hero: "juggernaut",
        rarity: 1,
        tags: ["主动", "范围", "持续伤害"],
    }),
    skill({
        abilityName: "juggernaut_healing_ward",
        name: "治疗守卫",
        desc: "在指定位置召唤治疗守卫，持续治疗附近友军。",
        kind: "active",
        target: "point",
        hero: "juggernaut",
        rarity: 1,
        tags: ["主动", "治疗", "召唤"],
    }),
    skill({
        abilityName: "juggernaut_blade_dance",
        name: "剑舞",
        desc: "普通攻击有概率打出暴击。",
        kind: "passive",
        hero: "juggernaut",
        rarity: 0,
        tags: ["被动", "暴击"],
    }),
    skill({
        abilityName: "juggernaut_omni_slash",
        name: "无敌斩",
        desc: "对指定目标发动无敌斩，快速斩击多次。",
        kind: "active",
        target: "target",
        hero: "juggernaut",
        rarity: 2,
        tags: ["主动", "爆发", "单体"],
    }),

    skill({
        abilityName: "phantom_assassin_stifling_dagger",
        name: "窒息匕首",
        desc: "投出窒息匕首，造成伤害并减速目标。",
        kind: "active",
        target: "target",
        hero: "phantom_assassin",
        rarity: 0,
        tags: ["主动", "单体", "减速"],
    }),
    skill({
        abilityName: "phantom_assassin_phantom_strike",
        name: "幻影突袭",
        desc: "瞬间突袭至目标身边，并获得攻击速度。",
        kind: "active",
        target: "target",
        hero: "phantom_assassin",
        rarity: 1,
        tags: ["主动", "位移", "攻速"],
    }),
    skill({
        abilityName: "phantom_assassin_immaterial",
        name: "魅影无形",
        desc: "获得闪避概率，更容易躲开普通攻击。",
        kind: "passive",
        hero: "phantom_assassin",
        rarity: 0,
        tags: ["被动", "闪避", "生存"],
    }),
    skill({
        abilityName: "phantom_assassin_coup_de_grace",
        name: "恩赐解脱",
        desc: "普通攻击有概率打出高倍暴击。",
        kind: "passive",
        hero: "phantom_assassin",
        rarity: 2,
        tags: ["被动", "暴击"],
    }),

    // ------------------------------------------------------------------
    // Cross-hero active skills — 12
    // ------------------------------------------------------------------
    skill({
        abilityName: "sven_storm_bolt",
        name: "风暴之锤",
        desc: "掷出风暴之锤，对目标造成伤害并眩晕。",
        kind: "active",
        target: "target",
        rarity: 1,
        tags: ["主动", "控制", "单体"],
    }),
    skill({
        abilityName: "lina_dragon_slave",
        name: "龙破斩",
        desc: "向前方喷出龙焰，对直线上的敌人造成范围伤害。",
        kind: "active",
        target: "point",
        rarity: 1,
        tags: ["主动", "清场", "直线"],
    }),
    skill({
        abilityName: "crystal_maiden_crystal_nova",
        name: "冰霜新星",
        desc: "向周围释放冰霜新星，造成伤害并减速敌人。",
        kind: "active",
        target: "none",
        rarity: 1,
        tags: ["主动", "范围", "减速"],
    }),
    skill({
        abilityName: "axe_berserkers_call",
        name: "狂战士之吼",
        desc: "怒吼嘲讽周围敌人，并短暂提升自身护甲。",
        kind: "active",
        target: "none",
        rarity: 1,
        tags: ["主动", "范围", "控制"],
    }),
    skill({
        abilityName: "tidehunter_anchor_smash",
        name: "锚击",
        desc: "挥舞船锚横扫周围敌人，造成物理伤害。",
        kind: "active",
        target: "none",
        rarity: 1,
        tags: ["主动", "范围", "近战"],
    }),
    skill({
        abilityName: "dragon_knight_breathe_fire",
        name: "火焰气息",
        desc: "向前方喷吐火焰，灼烧锥形范围内的敌人。",
        kind: "active",
        target: "point",
        rarity: 1,
        tags: ["主动", "清场", "锥形"],
    }),
    skill({
        abilityName: "beastmaster_wild_axes",
        name: "野性之斧",
        desc: "投出往返飞斧，对路径上的敌人造成伤害。",
        kind: "active",
        target: "point",
        rarity: 1,
        tags: ["主动", "清场", "远程"],
    }),
    skill({
        abilityName: "zuus_arc_lightning",
        name: "弧形闪电",
        desc: "释放会在敌人之间弹射的弧形闪电。",
        kind: "active",
        target: "target",
        rarity: 1,
        tags: ["主动", "弹射", "魔法"],
    }),
    skill({
        abilityName: "antimage_blink",
        name: "闪烁",
        desc: "瞬间闪烁到指定位置。",
        kind: "active",
        target: "point",
        rarity: 1,
        tags: ["主动", "位移", "机动"],
    }),
    skill({
        abilityName: "slark_pounce",
        name: "突袭",
        desc: "向前跃出扑向目标位置，打击落点附近的敌人。",
        kind: "active",
        target: "point",
        rarity: 1,
        tags: ["主动", "位移", "机动"],
    }),
    skill({
        abilityName: "riki_smoke_screen",
        name: "烟幕",
        desc: "在目标区域布下烟幕，沉默并干扰其中的敌人。",
        kind: "active",
        target: "point",
        rarity: 1,
        tags: ["主动", "控制", "范围"],
    }),
    skill({
        abilityName: "centaur_hoof_stomp",
        name: "蹄踏",
        desc: "重踏地面，眩晕并伤害周围敌人。",
        kind: "active",
        target: "none",
        rarity: 1,
        tags: ["主动", "控制", "范围"],
    }),

    // ------------------------------------------------------------------
    // Cross-hero passive skills — 12
    // ------------------------------------------------------------------
    skill({
        abilityName: "axe_counter_helix",
        name: "反击螺旋",
        desc: "受到攻击时有概率旋转反击周围敌人。",
        kind: "passive",
        rarity: 1,
        tags: ["被动", "受击触发", "范围"],
    }),
    skill({
        abilityName: "kunkka_tidebringer",
        name: "潮汐使者",
        desc: "普通攻击会顺劈目标身后一定范围内的敌人。",
        kind: "passive",
        rarity: 1,
        tags: ["被动", "顺劈", "范围"],
    }),
    skill({
        abilityName: "luna_moon_glaive",
        name: "月刃",
        desc: "普通攻击会在附近敌人之间弹射。",
        kind: "passive",
        rarity: 1,
        tags: ["被动", "弹射", "清场"],
    }),
    skill({
        abilityName: "life_stealer_feast",
        name: "盛宴",
        desc: "普通攻击会按目标最大生命回复自身。",
        kind: "passive",
        rarity: 1,
        tags: ["被动", "吸血", "续航"],
    }),
    skill({
        abilityName: "legion_commander_moment_of_courage",
        name: "勇气之霎",
        desc: "受到普通攻击时有概率立刻反击并回复生命。",
        kind: "passive",
        rarity: 1,
        tags: ["被动", "受击触发", "续航"],
    }),
    skill({
        abilityName: "tidehunter_kraken_shell",
        name: "海妖外壳",
        desc: "被动减少受到的伤害，并在承受一定伤害后清除负面状态。",
        kind: "passive",
        rarity: 2,
        tags: ["被动", "减伤", "生存"],
    }),
    skill({
        abilityName: "drow_ranger_marksmanship",
        name: "射手天赋",
        desc: "被动提升敏捷，普通攻击有概率穿透护甲造成额外伤害。",
        kind: "passive",
        rarity: 1,
        tags: ["被动", "攻击", "穿透"],
    }),
    skill({
        abilityName: "faceless_void_time_lock",
        name: "时间锁定",
        desc: "普通攻击有概率造成额外伤害并短暂眩晕目标。",
        kind: "passive",
        rarity: 1,
        tags: ["被动", "攻击触发", "控制"],
    }),
    skill({
        abilityName: "slardar_bash",
        name: "深海重击",
        desc: "普通攻击有概率重击目标，造成额外伤害并眩晕。",
        kind: "passive",
        rarity: 1,
        tags: ["被动", "攻击触发", "控制"],
    }),
    skill({
        abilityName: "viper_corrosive_skin",
        name: "腐蚀皮肤",
        desc: "受到攻击时对攻击者造成持续伤害并减速。",
        kind: "passive",
        rarity: 1,
        tags: ["被动", "受击触发", "减速"],
    }),
    skill({
        abilityName: "tiny_craggy_exterior",
        name: "崎岖外表",
        desc: "提升护甲；受到近战攻击时有概率眩晕攻击者。",
        kind: "passive",
        rarity: 0,
        tags: ["被动", "生存", "控制"],
    }),
    skill({
        abilityName: "chaos_knight_chaos_strike",
        name: "混沌一击",
        desc: "普通攻击有概率打出暴击并回复生命。",
        kind: "passive",
        rarity: 1,
        tags: ["被动", "暴击", "续航"],
    }),
];

export function findSkill(id: string): SkillDef | undefined {
    for (const def of SKILLS) {
        if (def.id === id) return def;
    }
    return undefined;
}

export function findSkillByAbility(abilityName: string): SkillDef | undefined {
    for (const def of SKILLS) {
        if (def.abilityName === abilityName) return def;
    }
    return undefined;
}

export function skillsForHero(heroId: string): SkillDef[] {
    const out: SkillDef[] = [];
    for (const def of SKILLS) {
        if (def.hero === heroId) out.push(def);
    }
    return out;
}

export function isSkillId(id: string): boolean {
    return id.indexOf("skill_") === 0 && findSkill(id) !== undefined;
}

// ---------------------------------------------------------------------------
// Offer generation (skills + existing upgrades share the 3-card draft)
// ---------------------------------------------------------------------------

export interface OwnedSkill {
    id: string;
    level: number;
}

export type SupplyCardKind = "upgrade" | "skill";

export interface SupplyOfferCard {
    kind: SupplyCardKind;
    id: string;
    name: string;
    desc: string;
    icon: string;
    rarity: number;
    tags: string[];
    /** Current level before picking (0 = new skill). */
    level: number;
    maxLevel: number;
    evolves: boolean;
    /** Skill card only. */
    skillDef?: SkillDef;
    /** New skill while all 4 slots are full: picking it requires replacing one. */
    needsReplace?: boolean;
    /** Upgrade card only. */
    upgradeDef?: UpgradeDef;
}

export interface SupplyOfferInput {
    upgradeLevels: Record<string, number>;
    ownedSkills: OwnedSkill[];
    heroId: string;
    wave: number;
    /** Consecutive previous supply offers that contained zero skill cards. */
    drought: number;
    rng: RandomSource;
    favoredTags?: string[];
}

export function ownedSkillLevel(owned: OwnedSkill[], skillId: string): number {
    for (const s of owned) {
        if (s.id === skillId) return s.level;
    }
    return 0;
}

export function skillWeight(def: SkillDef, heroId: string, favoredTags: string[] = []): number {
    let w = def.hero === heroId ? SIGNATURE_SKILL_WEIGHT : 1;
    // Epic skills are a little rarer than common ones, without ever approaching 0.
    if (def.rarity === 1) w *= 0.9;
    else if (def.rarity === 2) w *= 0.75;
    if (favoredTags.length > 0) {
        let matches = 0;
        for (const t of def.tags) {
            for (const fav of favoredTags) {
                if (fav === t) matches += 1;
            }
        }
        if (matches > 0) w *= 1 + 0.25 * Math.min(2, matches);
    }
    return w;
}

/** Candidate skills the player can still pick or upgrade. */
export function draftableSkills(owned: OwnedSkill[]): SkillDef[] {
    const pool: SkillDef[] = [];
    for (const def of SKILLS) {
        const lv = ownedSkillLevel(owned, def.id);
        if (lv < MAX_SKILL_LEVEL) pool.push(def);
    }
    return pool;
}

/** Weighted sample without replacement. */
export function rollSkillCards(
    owned: OwnedSkill[],
    heroId: string,
    count: number,
    rng: RandomSource,
    favoredTags: string[] = [],
): SkillDef[] {
    const pool = draftableSkills(owned);
    const picked: SkillDef[] = [];
    while (picked.length < count && pool.length > 0) {
        let total = 0;
        const weights: number[] = [];
        for (const def of pool) {
            const w = skillWeight(def, heroId, favoredTags);
            weights.push(w);
            total += w;
        }
        let r = rng.next() * total;
        let idx = pool.length - 1;
        for (let i = 0; i < pool.length; i++) {
            r -= weights[i];
            if (r < 0) {
                idx = i;
                break;
            }
        }
        picked.push(pool[idx]);
        pool.splice(idx, 1);
    }
    return picked;
}

/**
 * Which skill-card count should this 3-card offer contain?
 *  - wave 1: exactly 1 (guaranteed first skill).
 *  - after 2 consecutive skill-less offers: at least 1.
 *  - otherwise: 0 / 1 / 2 at 20% / 40% / 40% (~40% of all cards).
 */
export function desiredSkillCardCount(wave: number, drought: number, rng: RandomSource): number {
    if (wave <= 1) return 1;
    if (drought >= 2) return 1;
    const r = rng.next();
    if (r < 0.2) return 0;
    if (r < 0.6) return 1;
    return 2;
}

export function rollSupplyOffer(input: SupplyOfferInput): SupplyOfferCard[] {
    const favored = input.favoredTags ?? [];
    const skillCountWanted = Math.min(
        MAX_SKILL_CARDS_PER_OFFER,
        desiredSkillCardCount(input.wave, input.drought, input.rng),
    );

    const pickedSkills = rollSkillCards(input.ownedSkills, input.heroId, skillCountWanted, input.rng, favored);
    const cards: SupplyOfferCard[] = [];
    const full = input.ownedSkills.length >= MAX_SKILL_SLOTS;

    for (const def of pickedSkills) {
        const lv = ownedSkillLevel(input.ownedSkills, def.id);
        const needsReplace = lv === 0 && full;
        const tags: string[] = [];
        if (def.hero === input.heroId) tags.push("本命");
        tags.push(def.kind === "active" ? "主动" : "被动");
        for (const t of def.tags) {
            if (tags.indexOf(t) < 0) tags.push(t);
        }
        cards.push({
            kind: "skill",
            id: def.id,
            name: def.name,
            desc: def.desc,
            icon: def.icon,
            rarity: def.rarity,
            tags,
            level: lv,
            maxLevel: MAX_SKILL_LEVEL,
            evolves: false,
            skillDef: def,
            needsReplace,
        });
    }

    // Always keep room for at least one normal upgrade card when upgrades remain.
    const upgradeCount = Math.max(0, 3 - cards.length);
    if (upgradeCount > 0) {
        const upgrades = rollUpgradeOffer(
            input.upgradeLevels,
            upgradeCount,
            input.rng,
            favored,
            input.heroId,
        );
        for (const def of upgrades) {
            const cur = input.upgradeLevels[def.id] ?? 0;
            cards.push({
                kind: "upgrade",
                id: def.id,
                name: def.name,
                desc: "",
                icon: def.icon,
                rarity: def.rarity,
                tags: def.tags,
                level: cur,
                maxLevel: def.maxLevel,
                evolves: def.maxLevel > 1 && cur + 1 >= def.maxLevel,
                upgradeDef: def,
            });
        }
    }

    // Shuffle the mixed cards so skill cards do not always sit on the left.
    for (let i = cards.length - 1; i > 0; i--) {
        const j = Math.floor(input.rng.next() * (i + 1));
        const tmp = cards[i];
        cards[i] = cards[j];
        cards[j] = tmp;
    }
    return cards;
}

export function offerHasSkillCard(cards: SupplyOfferCard[]): boolean {
    for (const c of cards) {
        if (c.kind === "skill") return true;
    }
    return false;
}

/** Apply a picked new skill/upgrade to the ordered slot list (pure, for tests + server). */
export function applySkillPick(
    owned: OwnedSkill[],
    skillId: string,
    replaceSkillId?: string,
): OwnedSkill[] {
    const out: OwnedSkill[] = [];
    for (const s of owned) out.push({ id: s.id, level: s.level });
    const level = ownedSkillLevel(out, skillId);
    if (level > 0) {
        for (const s of out) {
            if (s.id === skillId && s.level < MAX_SKILL_LEVEL) s.level += 1;
        }
        return out;
    }
    if (out.length < MAX_SKILL_SLOTS) {
        out.push({ id: skillId, level: 1 });
        return out;
    }
    if (!replaceSkillId) return out;
    for (const s of out) {
        if (s.id === replaceSkillId) {
            s.id = skillId;
            s.level = 1;
            return out;
        }
    }
    return out;
}