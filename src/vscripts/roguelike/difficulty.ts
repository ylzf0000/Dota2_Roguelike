/**
 * Run difficulty tiers.
 *
 * IMPORTANT (user preference): every tier is purely a challenge choice — we
 * never put negative effects on items or omens. Difficulty only scales enemies.
 */
export type DifficultyId = "normal" | "hard" | "nightmare";

export interface DifficultyDef {
    id: DifficultyId;
    name: string;
    /** Short one-line identity shown on the card tags. */
    tagline: string;
    desc: string;
    icon: string;
    /** Multiplier on regular creeps' HP scaling (baseline S57e = 1.0). */
    hpMult: number;
    /** Multiplier on outgoing damage for creeps, elites and bosses. */
    dmgMult: number;
    /** Absolute target HP multiples for hero elites / bosses. */
    eliteHpMult: number;
    bossHpMult: number;
    miniBossHpMult: number;
    /** Max simultaneous hero elites. */
    eliteCap: number;
}

export const DIFFICULTIES: DifficultyDef[] = [
    {
        id: "normal",
        name: "普通",
        tagline: "标准难度",
        desc: "标准节奏：敌人稳步变强，适合熟悉三大流派与随机货架。",
        icon: "s2r://panorama/images/items/broadsword_png.vtex",
        hpMult: 2.6,
        dmgMult: 1.35,
        eliteHpMult: 2.2,
        bossHpMult: 4.5,
        miniBossHpMult: 7.8,
        eliteCap: 4,
    },
    {
        id: "hard",
        name: "困难",
        tagline: "硬核挑战",
        desc: "敌人更肉、打人更疼，英雄精英更多；需要走位与成体系的装备。",
        icon: "s2r://panorama/images/items/ogre_axe_png.vtex",
        hpMult: 3.6,
        dmgMult: 1.6,
        eliteHpMult: 2.5,
        bossHpMult: 4.95,
        miniBossHpMult: 8.4,
        eliteCap: 4,
    },
    {
        id: "nightmare",
        name: "噩梦",
        tagline: "极限模式",
        desc: "高压挑战：怪群极肉、Boss 凶猛，贪一个错误装备就可能倒下。",
        icon: "s2r://panorama/images/items/abyssal_blade_png.vtex",
        hpMult: 4.8,
        dmgMult: 1.9,
        eliteHpMult: 2.85,
        bossHpMult: 5.4,
        miniBossHpMult: 9.0,
        eliteCap: 4,
    },
];

/**
 * Difficulty ramps in over waves 1..12 instead of applying the full multiplier
 * from wave 1 (flat high multipliers on additive creep scaling wiped
 * single-target builds before wave 5). Wave 12+ uses the full tier multiplier.
 */
export function difficultyRamp(wave: number): number {
    const w = Math.max(1, Math.min(12, Math.floor(wave)));
    return 0.25 + 0.75 * (w - 1) / 11;
}

export function defaultDifficulty(): DifficultyDef {
    return DIFFICULTIES[0];
}

export function findDifficulty(id: string): DifficultyDef | undefined {
    for (const d of DIFFICULTIES) if (d.id === id) return d;
    return undefined;
}