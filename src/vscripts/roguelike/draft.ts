/**
 * Pure draft logic: eligibility, rarity weights, weighted distinct picks.
 * No Dota globals -> unit-tested by tests/upgrades.test.cjs.
 */
import { RARITY_WEIGHTS, UPGRADES, UpgradeDef } from "./upgrades";

/** Minimal RNG surface so tests can pass a stub. */
export interface RandomSource {
    next(): number;
}

export function rarityWeight(rarity: number): number {
    const idx = Math.max(0, Math.min(RARITY_WEIGHTS.length - 1, Math.floor(rarity)));
    return RARITY_WEIGHTS[idx];
}

/**
 * Rarity is now a REAL weight (was previously only a border colour):
 * common 5, rare 3, epic 2.  Opening-only uniques keep their 0.6 multiplier
 * once they re-enter the pool.
 */
export function upgradeWeight(def: UpgradeDef): number {
    return rarityWeight(def.rarity) * (def.unique ? 0.6 : 1);
}

/** The still-pickable pool: not yet at max level, and usable by this hero. */
export function draftablePool(levels: Record<string, number>, heroId?: string): UpgradeDef[] {
    const pool: UpgradeDef[] = [];
    for (const def of UPGRADES) {
        if (heroId !== undefined && def.hero !== undefined && def.hero !== heroId) continue;
        if ((levels[def.id] ?? 0) < def.maxLevel) pool.push(def);
    }
    return pool;
}

/** Weighted sampling WITHOUT replacement. */
export function rollUpgradeOffer(levels: Record<string, number>, count: number, rng: RandomSource, favoredTags: string[] = [], heroId?: string): UpgradeDef[] {
    const pool = draftablePool(levels, heroId);
    const picked: UpgradeDef[] = [];
    while (picked.length < count && pool.length > 0) {
        const weights: number[] = [];
        let total = 0;
        for (const def of pool) {
            let w = upgradeWeight(def);
            if (favoredTags.length > 0) {
                let matches = 0;
                for (const t of def.tags) {
                    for (const fav of favoredTags) {
                        if (fav === t) matches += 1;
                    }
                }
                if (matches > 0) w *= 1 + 0.4 * Math.min(2, matches);
            }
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
