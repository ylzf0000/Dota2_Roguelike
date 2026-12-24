/**
 * Single source of truth for every upgrade number.
 *
 * Both the text renderer (upgrades.ts) and the gameplay modifiers import from
 * here.  Add a new upgrade by adding one branch here + one entry in UPGRADES;
 * never write the same literal in a description and in a modifier again.
 *
 * Pure TypeScript (no Dota globals): also exercised by tests/upgrades.test.cjs.
 */

export const MAX_UPGRADE_LEVEL = 5;

/** Any number a template may reference, e.g. {per}, {amount}. */
export type UpgradeNumbers = Record<string, number>;

export function upgradeNumbers(id: string, lvl: number): UpgradeNumbers {
    const L = Math.max(1, Math.floor(lvl));
    const evolved = L >= MAX_UPGRADE_LEVEL;
    switch (id) {
        case "damage": {
            const per = 12;
            const evoBonus = 30;
            return { per, evoBonus, amount: L * per + (evolved ? evoBonus : 0) };
        }
        case "attackspeed": {
            const per = 20;
            const evoBonus = 40;
            return { per, evoBonus, amount: L * per + (evolved ? evoBonus : 0) };
        }
        case "movespeed": {
            const per = 20;
            const evoBonus = 40;
            return { per, evoBonus, amount: L * per + (evolved ? evoBonus : 0) };
        }
        case "health": {
            const per = 120;
            return { per, amount: L * per, evoRegen: evolved ? 8 : 0 };
        }
        case "regen": {
            const per = 4;
            const evoBonus = 5;
            return { per, evoBonus, amount: L * per + (evolved ? evoBonus : 0) };
        }
        case "armor": {
            const per = 3;
            const evoBonus = 10;
            return {
                per,
                evoBonus,
                evoMagicResist: evolved ? 15 : 0,
                amount: L * per + (evolved ? evoBonus : 0),
            };
        }
        case "range": {
            const per = 80;
            const evoBonus = 150;
            return { per, evoBonus, amount: L * per + (evolved ? evoBonus : 0) };
        }
        case "crit": {
            const per = 8;
            return {
                per,
                chance: L * per,
                baseMultPct: 200,
                evoMultPct: 300,
                multPct: evolved ? 300 : 200,
            };
        }
        case "lifesteal": {
            const per = 5;
            const evoBonus = 5;
            return {
                per,
                evoBonus,
                pct: L * per + (evolved ? evoBonus : 0),
                evoHealPct: evolved ? 1 : 0,
            };
        }
        case "splash": {
            const per = 25;
            const evoBonus = 15;
            return {
                per,
                evoBonus,
                pct: L * per + (evolved ? evoBonus : 0),
                baseRadius: 250,
                evoRadius: 400,
                radius: evolved ? 400 : 250,
            };
        }
        case "chain": {
            const interval = 4;
            const base = 60;
            const per = 35;
            return {
                interval,
                per,
                jumps: evolved ? 4 : 2,
                maxJumps: 4,
                damage: (base + per * L) * (evolved ? 1.5 : 1),
                evoMult: 1.5,
            };
        }
        case "burn": {
            const per = 16;
            return {
                per,
                duration: evolved ? 5 : 3,
                baseDuration: 3,
                evoDuration: 5,
                dps: per * L * (evolved ? 1.5 : 1),
                evoMult: 1.5,
            };
        }
        case "unique_shrapnel":
            return {
                chance: 20 + 3 * (L - 1),
                dmgMult: 1 + 0.2 * (L - 1),
                radiusMult: 1 + 0.08 * (L - 1),
                baseLevel: 1,
            };
        case "unique_assassinate":
            return {
                chance: 25 + 3 * (L - 1),
                dmgMult: 1 + 0.2 * (L - 1),
                baseLevel: 1,
            };
        case "unique_split":
            return {
                targets: 2 + Math.floor((L - 1) / 2),
                factorPct: Math.round((0.55 + 0.05 * (L - 1)) * 100),
                tierSize: 2,
                tierTargets: 1,
            };
        case "unique_whirlwind":
            return {
                interval: 5,
                duration: 2.5,
                radius: 320,
                msPct: 15,
                dps: (50 + 32 * (L - 1)) * (evolved ? 1.5 : 1),
                evoMult: 1.5,
            };
        case "unique_blood_slash":
            return {
                interval: 4,
                radius: 300,
                bonusPct: 120 + 25 * (L - 1),
                healPct: 35 + 5 * (L - 1),
            };
        case "assassinate_aoe":
            return { radius: 550 };
        case "focus":
            return { perStackPct: 2 * L, maxStacks: 8, window: 3 };
        case "last_stand":
            return { thresholdPct: 40, asBonus: 10 * L, drPct: 10 + 2 * L };
        case "hunter_quest":
            return {
                questTarget: 30,
                rewardDamage: 30,
                rewardAttackSpeed: 20,
                rewardHealPct: 15,
            };
        case "proc_mastery":
            return { bonusPct: 20 * L };
        case "crit_convert":
            return { chanceUnit: 1, perChancePct: 1 + 0.25 * (L - 1) };
    }
    return {};
}
