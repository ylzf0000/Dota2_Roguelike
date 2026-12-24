/**
 * Opening run styles ("开局流派"): pure-positive identities chosen at run start.
 * Each style belongs to a playable hero, grants its unique upgrade + one free
 * starter item, and gently biases upgrade offers and shop shelf rolls towards
 * its tags.
 */
import { SHOP_TAG_BARRAGE, SHOP_TAG_BURN, SHOP_TAG_CRIT, SHOP_TAG_ECON, SHOP_TAG_MOBILITY, SHOP_TAG_SKILL, SHOP_TAG_TANK } from "./shop_meta";

export interface RunStyleDef {
    id: string;
    /** Which hero this style belongs to ("sniper" / "juggernaut"). */
    heroId: string;
    name: string;
    /** Unique upgrade id from upgrades.ts that represents this style. */
    uniqueUpgrade: string;
    /** Free starter item (must be a pure-positive catalog item). */
    startingItem: string;
    startingItemName: string;
    /** One-line style fantasy shown on the opening card. */
    tagline: string;
    /** Shop shelf tags this style favors. */
    shopTags: string[];
    /** Upgrade tags this style favors (matched against UpgradeDef.tags). */
    upgradeTags: string[];
}

export const RUN_STYLES: RunStyleDef[] = [
    // --- 狙击手（远程） ---
    {
        id: "style_assassinate",
        heroId: "sniper",
        name: "处决狙击",
        uniqueUpgrade: "unique_assassinate",
        startingItem: "item_claymore",
        startingItemName: "铁阔剑",
        tagline: "单发高伤、暴击与处决，货架和强化更偏向暴击。",
        shopTags: [SHOP_TAG_CRIT],
        upgradeTags: ["暴击", "暗杀", "攻击", "普通攻击", "条件", "转化"],
    },
    {
        id: "style_barrage",
        heroId: "sniper",
        name: "弹幕风暴",
        uniqueUpgrade: "unique_split",
        startingItem: "item_blitz_knuckles",
        startingItemName: "欢欣之刃",
        tagline: "分裂箭、攻速与连锁，货架和强化更偏向弹幕。",
        shopTags: [SHOP_TAG_BARRAGE],
        upgradeTags: ["攻速", "分裂", "闪电", "溅射", "触发", "叠层"],
    },
    {
        id: "style_burn",
        heroId: "sniper",
        name: "烈焰炮台",
        uniqueUpgrade: "unique_shrapnel",
        startingItem: "item_ogre_axe",
        startingItemName: "食人魔之斧",
        tagline: "榴霰弹、灼烧与范围压制，货架和强化更偏向灼烧与技能。",
        shopTags: [SHOP_TAG_BURN, SHOP_TAG_SKILL],
        upgradeTags: ["灼烧", "范围", "触发", "专精", "技能"],
    },
    // --- 剑圣（近战） ---
    {
        id: "style_whirlwind",
        heroId: "juggernaut",
        name: "旋风战体",
        uniqueUpgrade: "unique_whirlwind",
        startingItem: "item_ogre_axe",
        startingItemName: "食人魔之斧",
        tagline: "剑刃风暴清场、旋风中加速，货架和强化更偏向生存与机动。",
        shopTags: [SHOP_TAG_TANK, SHOP_TAG_MOBILITY],
        upgradeTags: ["范围", "触发", "旋风", "移速", "生存"],
    },
    {
        id: "style_blood_slash",
        heroId: "juggernaut",
        name: "嗜血狂战",
        uniqueUpgrade: "unique_blood_slash",
        startingItem: "item_claymore",
        startingItemName: "铁阔剑",
        tagline: "单挑爆发与吸血，货架和强化更偏向暴击与攻击。",
        shopTags: [SHOP_TAG_CRIT, SHOP_TAG_TANK],
        upgradeTags: ["暴击", "吸血", "攻击", "爆发", "续航", "触发"],
    },
    {
        id: "style_blade_storm",
        heroId: "juggernaut",
        name: "裂空剑舞",
        uniqueUpgrade: "unique_split",
        startingItem: "item_blitz_knuckles",
        startingItemName: "欢欣之刃",
        tagline: "分裂剑刃、攻速与连锁，近战也能横扫成群敌人。",
        shopTags: [SHOP_TAG_BARRAGE],
        upgradeTags: ["攻速", "分裂", "闪电", "溅射", "触发", "叠层"],
    },
    // --- 幻影刺客（近战刺客） ---
    {
        id: "style_pa_dagger",
        heroId: "phantom_assassin",
        name: "撒币飞刀",
        uniqueUpgrade: "unique_pa_dagger",
        startingItem: "item_blitz_knuckles",
        startingItemName: "欢欣之刃",
        tagline: "自动连发窒息匕首、命中掉金币，货架和强化更偏向经济与触发。",
        shopTags: [SHOP_TAG_ECON, SHOP_TAG_CRIT],
        upgradeTags: ["匕首", "经济", "触发", "攻击", "攻速"],
    },
    {
        id: "style_pa_ambush",
        heroId: "phantom_assassin",
        name: "暗影突袭",
        uniqueUpgrade: "unique_pa_ambush",
        startingItem: "item_phase_boots",
        startingItemName: "相位鞋",
        tagline: "每 4 次普攻瞬移突袭并爆发攻速，货架和强化更偏向机动与攻速。",
        shopTags: [SHOP_TAG_MOBILITY, SHOP_TAG_BARRAGE],
        upgradeTags: ["突袭", "机动", "攻速", "触发", "攻击"],
    },
    {
        id: "style_pa_brawl",
        heroId: "phantom_assassin",
        name: "魅影硬刚",
        uniqueUpgrade: "unique_pa_brawl",
        startingItem: "item_vanguard",
        startingItemName: "先锋盾",
        tagline: "高闪避、高生命，贴身横扫敌人并回血硬刚到底，货架和强化更偏向生存。",
        shopTags: [SHOP_TAG_TANK],
        upgradeTags: ["闪避", "生存", "范围", "吸血", "续航"],
    },
    {
        id: "style_pa_glass",
        heroId: "phantom_assassin",
        name: "玻璃大炮",
        uniqueUpgrade: "unique_pa_glass",
        startingItem: "item_claymore",
        startingItemName: "铁阔剑",
        tagline: "所有伤害与攻速全面暴涨、普攻溅射，极致输出且没有任何负面代价。",
        shopTags: [SHOP_TAG_CRIT],
        upgradeTags: ["暴击", "爆发", "攻速", "攻击", "范围"],
    },
];

export function stylesForHero(heroId: string): RunStyleDef[] {
    const out: RunStyleDef[] = [];
    for (const s of RUN_STYLES) {
        if (s.heroId === heroId) out.push(s);
    }
    return out;
}

export function findRunStyleByUnique(uniqueUpgrade: string, heroId?: string): RunStyleDef | undefined {
    for (const s of RUN_STYLES) {
        if (heroId !== undefined && s.heroId !== heroId) continue;
        if (s.uniqueUpgrade === uniqueUpgrade) return s;
    }
    return undefined;
}

export function findRunStyle(id: string): RunStyleDef | undefined {
    for (const s of RUN_STYLES) {
        if (s.id === id) return s;
    }
    return undefined;
}