/**
 * Curated metadata for the unified shop catalog.
 *
 * Design rules (user-confirmed):
 *  - Every item that can appear on the randomized shop shelf must be PURELY
 *    POSITIVE. Items with self-inflicted downsides (HP drain, silence, stat
 *    penalties, drop-on-death) and non-combat utility (wards, TP, dust, …) are
 *    kept in the catalog for reference but never enter the roll pool.
 *  - Tags are the hooks for build identity: the opening style and the upgrades
 *    the player already owns gently bias which tags appear on the shelf.
 */
import { ShopCatalogItem } from "./shop_catalog";

export const SHOP_TAG_CRIT = "暴击";
export const SHOP_TAG_BARRAGE = "弹幕";
export const SHOP_TAG_BURN = "灼烧";
export const SHOP_TAG_SKILL = "技能";
export const SHOP_TAG_TANK = "生存";
export const SHOP_TAG_MOBILITY = "机动";
export const SHOP_TAG_ECON = "经济";
export const SHOP_TAG_GENERIC = "通用";

export interface ShopItemMeta {
    /** 1 = cheap starter, 2 = mid, 3 = strong, 4 = late-game. */
    tier: number;
    tags: string[];
    /** false = catalog only (never rolled onto the shelf). */
    rollable: boolean;
}

export interface ShopRollItem extends ShopCatalogItem {
    tier: number;
    tags: string[];
}

/** Short item ids (without the `item_` prefix) that must NOT appear on the shelf. */
const NON_ROLLABLE: string[] = [
    // Utility / consumables / no combat value in the arena
    "tpscroll", "clarity", "smoke_of_deceit", "ward_observer", "ward_sentry",
    "dust", "tango", "flask", "enchanted_mango", "blood_grenade", "bottle",
    "faerie_fire", "infused_raindrop", "aghanims_shard", "moon_shard",
    "ultimate_scepter", "ultimate_scepter_2", "tome_of_aghanim", "gem",
    "cheese", "elixer",
    // Self-inflicted downsides / loss on death — never sell a downside
    "mask_of_madness", "armlet", "soul_ring", "rapier",
    // Neutral items with a known negative stat line
    "craggy_coat", "witless_shako", "ceremonial_robe", "red_ledger",
];

const TAG_GROUPS: { tag: string; ids: string[] }[] = [
    {
        tag: SHOP_TAG_CRIT,
        ids: [
            "claymore", "broadsword", "blades_of_attack", "ogre_axe", "demon_edge",
            "relic", "lesser_crit", "greater_crit", "sange", "sange_and_yasha",
            "kaya_and_sange", "basher", "abyssal_blade", "desolator", "bloodthorn",
            "silver_edge", "skypiercer", "monkey_king_bar", "nullifier", "skadi",
            "butterfly", "witch_blade", "mage_slayer", "phylactery", "heavens_halberd",
            "echo_sabre", "harpoon", "disperser", "giants_ring", "heavy_blade",
            "paladin_sword", "orb_of_destruction", "penta_edged_sword",
            "the_leveller", "titan_sliver", "rippers_lash", "vindicators_axe",
            "duelist_gloves", "giant_maul", "muertas_gun", "searing_signet",
            "rogue_giant_ring",
        ],
    },
    {
        tag: SHOP_TAG_BARRAGE,
        ids: [
            "gloves", "blitz_knuckles", "hyperstone", "quarterstaff", "moon_shard",
            "maelstrom", "mjollnir", "gungir", "orchid", "bloodthorn", "witch_blade",
            "echo_sabre", "harpoon", "disperser", "power_treads", "phase_boots",
            "berserkers_sabatons", "yasha", "sange_and_yasha", "yasha_and_kaya",
            "mask_of_madness", "butterfly", "monkey_king_bar", "nullifier",
            "grove_bow", "ballista", "enchanted_quiver", "stygian_desolator",
            "rogue_mjolnir_true", "claszian_timepiece", "rippers_lash",
            "penta_edged_sword", "sisters_shroud",
        ],
    },
    {
        tag: SHOP_TAG_BURN,
        ids: [
            "radiance", "cloak_of_flames", "meteor_hammer", "shivas_guard",
            "dagon", "ethereal_blade", "bloodstone", "octarine_core", "kaya",
            "kaya_and_sange", "yasha_and_kaya", "veil_of_discord", "flayers_bota",
            "pyrrhic_cloak", "searing_signet", "muertas_gun", "rogue_flame_cloak", "phoenix_ash",
            "dandelion_amulet", "vile_phial",
        ],
    },
    {
        tag: SHOP_TAG_SKILL,
        ids: [
            "staff_of_wizardry", "mystic_staff", "aether_lens", "octarine_core",
            "refresher", "sheepstick", "cyclone", "wind_waker", "glimmer_cape",
            "force_staff", "orchid", "bloodthorn", "veil_of_discord", "phylactery",
            "dagon", "ethereal_blade", "rod_of_atos", "shivas_guard",
            "crellas_crozier", "spell_prism", "enchanters_bauble", "harmonizer",
            "prophets_pendulum", "spellslinger", "occult_bracelet", "mana_draught",
            "soul_ring", "urn_of_shadows", "spirit_vessel", "bloodstone",
            "outworld_staff", "light_collector", "magnifying_monocle",
            "rogue_bless_box",
        ],
    },
    {
        tag: SHOP_TAG_TANK,
        ids: [
            "gauntlets", "belt_of_strength", "circlet", "bracer", "vanguard",
            "buckler", "pavise", "crimson_guard", "blade_mail", "heart",
            "soul_booster", "aeon_disk", "lotus_orb", "black_king_bar", "sphere",
            "assault", "shivas_guard", "skadi", "satanic", "guardian_greaves",
            "pipe", "helm_of_iron_will", "ring_of_regen", "ring_of_health",
            "ring_of_tarrasque", "reaver", "vitality_booster", "point_booster",
            "platemail", "chainmail", "splintmail", "ring_of_protection",
            "talisman_of_evasion", "ghost", "magic_wand", "magic_stick", "headdress",
            "ring_of_basilius", "vladmir", "mekansm", "holy_locket", "cloak",
            "shawl", "nether_shawl", "dragon_scale", "chipped_vest",
            "ash_legion_shield", "safety_bubble", "defiant_shell", "elven_tunic",
            "ironwood_tree", "vampire_fangs", "seeds_of_serenity", "faded_broach",
            "martyrs_plate", "ancient_guardian", "gale_guard", "gossamer_cape",
            "unwavering_condition", "sisters_shroud", "pyrrhic_cloak", "tidehunter_fish",
            "rogue_living_seed", "rogue_flame_cloak", "rogue_giant_ring",
            "vambrace", "ascetic_cap", "mysterious_hat", "spider_legs",
            "woodland_striders", "pogo_stick", "possessed_mask", "dormant_curio",
        ],
    },
    {
        tag: SHOP_TAG_MOBILITY,
        ids: [
            "boots", "boots_of_elves", "power_treads", "phase_boots", "travel_boots",
            "tranquil_boots", "arcane_boots", "guardian_greaves", "boots_of_bearing",
            "wind_lace", "blink", "swift_blink", "overwhelming_blink", "arcane_blink",
            "super_blink", "force_staff", "hurricane_pike", "cyclone", "wind_waker",
            "silver_edge", "invis_sword", "shadow_amulet", "force_boots",
            "woodland_striders", "spider_legs", "ninja_gear", "trickster_cloak",
            "paintball", "bullwhip", "quickening_charm", "pogo_stick", "flicker",
            "gossamer_cape", "flayers_bota",
        ],
    },
    {
        tag: SHOP_TAG_ECON,
        ids: [
            "hand_of_midas", "philosophers_stone", "foragers_kit", "stonefeather_satchel",
            "weighted_dice", "red_ledger", "tome_of_aghanim", "kobold_cup",
            "trusty_shovel", "misericorde", "broom_handle", "ogre_seal_totem",
        ],
    },
];

/** Short ids -> extra tags. Built once from the groups above. */
const TAG_BY_SHORT: Record<string, string[]> = {};
for (const group of TAG_GROUPS) {
    for (const short of group.ids) {
        const key = short.trim();
        if (!key || key.indexOf(" ") >= 0) continue;
        if (!TAG_BY_SHORT[key]) TAG_BY_SHORT[key] = [];
        if (TAG_BY_SHORT[key].indexOf(group.tag) < 0) TAG_BY_SHORT[key].push(group.tag);
    }
}

const ROLLABLE_BY_SHORT: Record<string, boolean> = {};
for (const short of NON_ROLLABLE) ROLLABLE_BY_SHORT[short] = false;

/**
 * Curated shelf pool (Session 59, extended Session 66 with Sacred Relic for Sun Radiance): ~121 hand-picked, clearly readable
 * pure-positive items.  The full 347-item catalog stays available in the
 * read-only 图鉴; only these enter the 6-card shelf so every card is a real
 * decision instead of a random stat-stick lottery.
 */
const CURATED_POOL_SHORTS: string[] = [
    // T1 (~26): cheap enablers / early identity
    "blades_of_attack", "gloves", "boots", "wind_lace", "ring_of_regen", "magic_wand",
    "bracer", "wraith_band", "circlet", "belt_of_strength", "chainmail", "orb_of_frost",
    "blight_stone", "orb_of_venom", "quelling_blade", "ring_of_health", "vampire_fangs",
    "chipped_vest", "shawl", "rogue_bless_box",
    "philosophers_stone", "grove_bow", "bullwhip",
    // T2 (~30): first real mechanics
    "claymore", "broadsword", "ogre_axe", "quarterstaff", "blitz_knuckles", "power_treads",
    "phase_boots", "tranquil_boots", "arcane_boots", "vanguard", "mekansm", "ghost",
    "cloak_of_flames", "veil_of_discord", "spell_prism", "phoenix_ash", "paladin_sword",
    "orb_of_destruction", "the_leveller", "penta_edged_sword", "vindicators_axe",
    "duelist_gloves", "stygian_desolator", "ballista", "enchanted_quiver", "spider_legs",
    "woodland_striders", "force_boots", "ninja_gear", "vambrace",
    "rogue_living_seed",
    // T3 (~28): build-defining mid game
    "blink", "hand_of_midas", "force_staff", "meteor_hammer", "maelstrom", "basher",
    "lesser_crit", "desolator", "orchid", "echo_sabre", "sange", "yasha", "kaya",
    "hyperstone", "demon_edge", "relic", "reaver", "aether_lens", "cyclone", "blade_mail",
    "aeon_disk", "soul_booster", "invis_sword", "heavens_halberd", "mage_slayer",
    "witch_blade", "giant_maul", "rippers_lash", "searing_signet", "dandelion_amulet",
    "flayers_bota", "rogue_flame_cloak", "rogue_giant_ring",
    // T4 (~24): late-game payoffs
    "heart", "satanic", "skadi", "butterfly", "monkey_king_bar", "greater_crit",
    "abyssal_blade", "silver_edge", "mjollnir", "gungir", "bloodthorn", "radiance",
    "shivas_guard", "assault", "black_king_bar", "sphere", "octarine_core", "refresher",
    "sheepstick", "ethereal_blade", "wind_waker", "guardian_greaves", "bfury", "manta",
    "sange_and_yasha", "kaya_and_sange", "harpoon", "disperser", "hurricane_pike",
    "nullifier", "skypiercer", "rogue_mjolnir_true",
];

const CURATED_SET: Record<string, boolean> = {};
for (const short of CURATED_POOL_SHORTS) CURATED_SET[short] = true;

/** Late-game custom items with hand-written identities. */
const CUSTOM_TAGS: Record<string, string[]> = {
    rogue_living_seed: [SHOP_TAG_TANK, SHOP_TAG_SKILL],
    rogue_flame_cloak: [SHOP_TAG_BURN, SHOP_TAG_TANK],
    rogue_giant_ring: [SHOP_TAG_CRIT, SHOP_TAG_TANK],
    rogue_mjolnir_true: [SHOP_TAG_BARRAGE],
    rogue_bless_box: [SHOP_TAG_ECON, SHOP_TAG_SKILL],
    rogue_trident: [SHOP_TAG_CRIT, SHOP_TAG_SKILL, SHOP_TAG_BARRAGE],
    rogue_sun_radiance: [SHOP_TAG_BURN, SHOP_TAG_TANK],
    rogue_blood_fury: [SHOP_TAG_CRIT, SHOP_TAG_TANK, SHOP_TAG_BARRAGE],
    rogue_star_cannon: [SHOP_TAG_CRIT, SHOP_TAG_BARRAGE],
};

export function shopTierForCost(cost: number): number {
    if (cost <= 700) return 1;
    if (cost <= 1800) return 2;
    if (cost <= 3500) return 3;
    return 4;
}

/** Meta lookup for one catalog item. Unknown items default to rollable/通用. */
export function shopMetaFor(item: ShopCatalogItem): ShopItemMeta {
    const short = item.id.indexOf("item_") === 0 ? item.id.substring(5) : item.id;
    const rollable = ROLLABLE_BY_SHORT[short] !== false && CURATED_SET[short] === true;
    let tags: string[] = [];
    if (CUSTOM_TAGS[short]) tags = CUSTOM_TAGS[short].slice();
    else if (TAG_BY_SHORT[short]) tags = TAG_BY_SHORT[short].slice();
    if (tags.length === 0) tags = [SHOP_TAG_GENERIC];
    return {
        tier: shopTierForCost(item.cost),
        tags,
        rollable,
    };
}

/** Turn a catalog entry into a shelf-roll candidate (tier + deduped tags). */
export function toShopRollItem(item: ShopCatalogItem): ShopRollItem {
    const meta = shopMetaFor(item);
    const uniqueTags: string[] = [];
    for (const tag of meta.tags) {
        if (uniqueTags.indexOf(tag) < 0) uniqueTags.push(tag);
    }
    return {
        id: item.id,
        cost: item.cost,
        cat: item.cat,
        icon: item.icon,
        tier: meta.tier,
        tags: uniqueTags,
    };
}