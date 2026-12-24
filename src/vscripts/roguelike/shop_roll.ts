/**
 * Random per-wave shop shelf ("每波 6 件随机货架").
 * Pure logic, no Dota globals -> exercised by tests/upgrades.test.cjs.
 */
import { RandomSource } from "./draft";
import { SHOP_ITEMS } from "./shop_catalog";
import {
    ShopRollItem,
    SHOP_TAG_BARRAGE,
    SHOP_TAG_BURN,
    SHOP_TAG_CRIT,
    SHOP_TAG_ECON,
    SHOP_TAG_GENERIC,
    SHOP_TAG_MOBILITY,
    SHOP_TAG_SKILL,
    SHOP_TAG_TANK,
    shopMetaFor,
    toShopRollItem,
} from "./shop_meta";

/** All items that may appear on the randomized shelf (catalog minus blocked entries). */
export function buildShopPool(): ShopRollItem[] {
    const pool: ShopRollItem[] = [];
    for (const item of SHOP_ITEMS) {
        if (shopMetaFor(item).rollable) pool.push(toShopRollItem(item));
    }
    return pool;
}

/** Tier availability weights by wave: [T1, T2, T3, T4]. */
export function tierWeightsForWave(wave: number): number[] {
    if (wave <= 2) return [1, 0, 0, 0];
    if (wave <= 5) return [0.6, 0.4, 0, 0];
    if (wave <= 9) return [0.25, 0.55, 0.2, 0];
    if (wave <= 13) return [0.05, 0.5, 0.35, 0.1];
    return [0, 0.3, 0.45, 0.25];
}

/** Upgrade id -> which shop tag it makes more likely. */
const UPGRADE_TO_SHOP_TAG: Record<string, string> = {
    damage: SHOP_TAG_CRIT,
    attackspeed: SHOP_TAG_BARRAGE,
    movespeed: SHOP_TAG_MOBILITY,
    health: SHOP_TAG_TANK,
    regen: SHOP_TAG_TANK,
    armor: SHOP_TAG_TANK,
    range: SHOP_TAG_CRIT,
    crit: SHOP_TAG_CRIT,
    lifesteal: SHOP_TAG_TANK,
    splash: SHOP_TAG_BARRAGE,
    chain: SHOP_TAG_BARRAGE,
    burn: SHOP_TAG_BURN,
    unique_shrapnel: SHOP_TAG_BURN,
    unique_assassinate: SHOP_TAG_CRIT,
    unique_split: SHOP_TAG_BARRAGE,
    unique_whirlwind: SHOP_TAG_TANK,
    unique_blood_slash: SHOP_TAG_CRIT,
    unique_pa_dagger: SHOP_TAG_ECON,
    unique_pa_ambush: SHOP_TAG_MOBILITY,
    unique_pa_brawl: SHOP_TAG_TANK,
    unique_pa_glass: SHOP_TAG_CRIT,
    assassinate_aoe: SHOP_TAG_CRIT,
    focus: SHOP_TAG_BARRAGE,
    last_stand: SHOP_TAG_TANK,
    hunter_quest: SHOP_TAG_CRIT,
    proc_mastery: SHOP_TAG_SKILL,
    crit_convert: SHOP_TAG_CRIT,
};

/**
 * Build the list of favored shelf tags from the opening style and the upgrades
 * the player already owns. Duplicates intentionally increase the weight.
 */
export function favoredShopTags(styleTags: string[], upgradeLevels: Record<string, number>): string[] {
    const out: string[] = [];
    for (const t of styleTags) {
        out.push(t);
        out.push(t);
    }
    for (const id in upgradeLevels) {
        const lvl = upgradeLevels[id] ?? 0;
        if (lvl <= 0) continue;
        const tag = UPGRADE_TO_SHOP_TAG[id];
        if (!tag) continue;
        const n = Math.min(3, lvl);
        for (let i = 0; i < n; i++) out.push(tag);
    }
    return out;
}

function itemWeight(it: ShopRollItem, wave: number, favoredTags: string[]): number {
    const tw = tierWeightsForWave(wave);
    const tierIndex = Math.max(0, Math.min(tw.length - 1, it.tier - 1));
    let w = tw[tierIndex];
    if (w <= 0) return 0;
    if (tierIndex === 0 && it.cost > 1800) return 0;
    // Affinity: item tags matched against the favored tag multiset (cap +75%).
    let matches = 0;
    for (const tag of it.tags) {
        if (tag === SHOP_TAG_GENERIC) continue;
        for (const fav of favoredTags) {
            if (fav === tag) matches += 1;
        }
    }
    if (matches > 0) w *= 1 + 0.25 * Math.min(3, matches);
    return w;
}

function sampleOne<T>(candidates: T[], weights: number[], rng: RandomSource): number {
    let total = 0;
    for (const w of weights) total += w;
    if (total <= 0) return -1;
    let r = rng.next() * total;
    for (let i = 0; i < candidates.length; i++) {
        r -= weights[i];
        if (r < 0) return i;
    }
    return candidates.length - 1;
}

/**
 * Roll `count` distinct items for this wave's shelf.
 *  - Only tiers allowed by the wave's tier weights can appear.
 *  - Favored tags gently raise the odds of matching items (never lock the pool).
 *  - If fewer than 2 rolled items are affordable with current `gold`, up to two
 *    slots are replaced by affordable candidates (when any exist).
 */
export function rollShopStock(
    pool: ShopRollItem[],
    wave: number,
    count: number,
    gold: number,
    rng: RandomSource,
    favoredTags: string[] = [],
): ShopRollItem[] {
    const remaining: ShopRollItem[] = [];
    for (const it of pool) if (it.cost > 0) remaining.push(it);
    const picked: ShopRollItem[] = [];
    while (picked.length < count && remaining.length > 0) {
        const weights: number[] = [];
        for (const it of remaining) weights.push(itemWeight(it, wave, favoredTags));
        const idx = sampleOne(remaining, weights, rng);
        if (idx < 0) break;
        picked.push(remaining[idx]);
        remaining.splice(idx, 1);
    }

    // Affordability guard: at least 2 items the player can actually buy now.
    let affordable = 0;
    for (const it of picked) if (it.cost <= gold) affordable += 1;
    let guard = 0;
    while (affordable < 2 && guard < 2 && remaining.length > 0) {
        guard += 1;
        const cheapCandidates: ShopRollItem[] = [];
        const cheapWeights: number[] = [];
        for (const it of remaining) {
            if (it.cost > gold) continue;
            const w = itemWeight(it, wave, favoredTags);
            if (w <= 0) continue;
            cheapCandidates.push(it);
            cheapWeights.push(w);
        }
        if (cheapCandidates.length === 0) break;
        // Replace the most expensive unaffordable pick.
        let replaceIdx = -1;
        let worstCost = -1;
        for (let i = 0; i < picked.length; i++) {
            if (picked[i].cost > gold && picked[i].cost > worstCost) {
                worstCost = picked[i].cost;
                replaceIdx = i;
            }
        }
        if (replaceIdx < 0) break;
        const ci = sampleOne(cheapCandidates, cheapWeights, rng);
        if (ci < 0) break;
        const chosen = cheapCandidates[ci];
        picked[replaceIdx] = chosen;
        // Remove from remaining (and from cheapCandidates by id).
        for (let i = remaining.length - 1; i >= 0; i--) {
            if (remaining[i].id === chosen.id) { remaining.splice(i, 1); break; }
        }
        affordable += 1;
    }
    return picked;
}