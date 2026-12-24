/**
 * Opening run styles ("开局流派"): pure-positive identities chosen at run start.
 * Each style grants the existing unique upgrade + one free starter item and
 * gently biases upgrade offers and shop shelf rolls towards its tags.
 */
import { SHOP_TAG_BARRAGE, SHOP_TAG_BURN, SHOP_TAG_CRIT, SHOP_TAG_SKILL } from "./shop_meta";

export interface RunStyleDef {
    id: string;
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
    {
        id: "style_assassinate",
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
        name: "烈焰炮台",
        uniqueUpgrade: "unique_shrapnel",
        startingItem: "item_ogre_axe",
        startingItemName: "食人魔之斧",
        tagline: "榴霰弹、灼烧与范围压制，货架和强化更偏向灼烧与技能。",
        shopTags: [SHOP_TAG_BURN, SHOP_TAG_SKILL],
        upgradeTags: ["灼烧", "范围", "触发", "专精", "技能"],
    },
];

export function findRunStyleByUnique(uniqueUpgrade: string): RunStyleDef | undefined {
    for (const s of RUN_STYLES) {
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