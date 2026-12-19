/**
 * Equipment shop catalog.
 *
 * Every entry maps to a real base-game Dota item (item_*), so the engine applies
 * its stats/abilities automatically once it is added to the hero's inventory.
 * Prices are our own gold currency (kills drop gold), NOT native Dota item costs.
 * `icon` is the file name under `panorama/images/items/<icon>.png`.
 */
export interface ShopItemDef {
    id: string;
    /** Base game item name passed to CreateItem. */
    item: string;
    icon: string;
    name: string;
    desc: string;
    price: number;
}

/** Main inventory slots we allow the player to fill with shop items. */
export const SHOP_CAPACITY = 6;

export const SHOP_ITEMS: ShopItemDef[] = [
    {
        id: "branches",
        item: "item_branches",
        icon: "branches",
        name: "铁树枝干",
        desc: "全属性 +1",
        price: 15,
    },
    {
        id: "gauntlets",
        item: "item_gauntlets",
        icon: "gauntlets",
        name: "力量手套",
        desc: "力量 +3",
        price: 25,
    },
    {
        id: "slippers",
        item: "item_slippers",
        icon: "slippers",
        name: "敏捷便鞋",
        desc: "敏捷 +3",
        price: 25,
    },
    {
        id: "circlet",
        item: "item_circlet",
        icon: "circlet",
        name: "头环",
        desc: "全属性 +2",
        price: 30,
    },
    {
        id: "boots",
        item: "item_boots",
        icon: "boots",
        name: "速度之靴",
        desc: "移动速度 +45",
        price: 30,
    },
    {
        id: "gloves",
        item: "item_gloves",
        icon: "gloves",
        name: "加速手套",
        desc: "攻击速度 +20",
        price: 35,
    },
    {
        id: "blades_of_attack",
        item: "item_blades_of_attack",
        icon: "blades_of_attack",
        name: "攻击之爪",
        desc: "攻击力 +9",
        price: 35,
    },
    {
        id: "ring_of_health",
        item: "item_ring_of_health",
        icon: "ring_of_health",
        name: "治疗指环",
        desc: "生命回复 +4.5/秒",
        price: 60,
    },
    {
        id: "blade_of_alacrity",
        item: "item_blade_of_alacrity",
        icon: "blade_of_alacrity",
        name: "欢欣之刃",
        desc: "敏捷 +10",
        price: 70,
    },
    {
        id: "ogre_axe",
        item: "item_ogre_axe",
        icon: "ogre_axe",
        name: "食人魔之斧",
        desc: "力量 +10",
        price: 70,
    },
    {
        id: "broadsword",
        item: "item_broadsword",
        icon: "broadsword",
        name: "阔剑",
        desc: "攻击力 +15",
        price: 75,
    },
    {
        id: "lifesteal",
        item: "item_lifesteal",
        icon: "lifesteal",
        name: "吸血面具",
        desc: "攻击吸血 18%",
        price: 80,
    },
    {
        id: "dragon_lance",
        item: "item_dragon_lance",
        icon: "dragon_lance",
        name: "魔龙枪",
        desc: "敏捷 +15、力量 +10、攻击距离 +130",
        price: 130,
    },
    {
        id: "lesser_crit",
        item: "item_lesser_crit",
        icon: "lesser_crit",
        name: "水晶剑",
        desc: "攻击力 +32，30% 几率造成 160% 暴击",
        price: 150,
    },
    {
        id: "maelstrom",
        item: "item_maelstrom",
        icon: "maelstrom",
        name: "漩涡",
        desc: "攻击力 +25、攻速 +25，25% 几率释放闪电链",
        price: 160,
    },
    {
        id: "hyperstone",
        item: "item_hyperstone",
        icon: "hyperstone",
        name: "振奋宝石",
        desc: "攻击速度 +60",
        price: 160,
    },
    {
        id: "demon_edge",
        item: "item_demon_edge",
        icon: "demon_edge",
        name: "恶魔刀锋",
        desc: "攻击力 +40",
        price: 190,
    },
    {
        id: "monkey_king_bar",
        item: "item_monkey_king_bar",
        icon: "monkey_king_bar",
        name: "金箍棒",
        desc: "攻击力 +55、攻速 +50，攻击不会落空",
        price: 240,
    },
    {
        id: "butterfly",
        item: "item_butterfly",
        icon: "butterfly",
        name: "蝴蝶",
        desc: "敏捷 +30、攻速 +30、攻击力 +30、闪避 30%",
        price: 260,
    },
    {
        id: "greater_crit",
        item: "item_greater_crit",
        icon: "greater_crit",
        name: "代达罗斯之殇",
        desc: "攻击力 +88，30% 几率造成 225% 暴击",
        price: 280,
    },
];

export function findShopItem(id: string): ShopItemDef | undefined {
    for (const def of SHOP_ITEMS) {
        if (def.id === id) return def;
    }
    return undefined;
}
