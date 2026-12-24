/**
 * Per-run environment omens ("本局词条"): one rolled at the start of every run.
 * Pure data + helpers (unit-tested).  Numeric fields are read both by
 * modifier_rogue_omen and by GameMode's wave/kill rules.
 *
 * DESIGN RULE: every omen is a PURE BOON. No negative stat lines, no
 * "gain X but take more damage / lose Y", and no extra-enemy penalty.
 */
import { RandomSource } from "./draft";

export interface RunOmenDef {
    id: string;
    name: string;
    desc: string;
    weight: number;
    // --- modifier_rogue_omen params (all additive bonuses) ---
    attackSpeed?: number;
    moveSpeed?: number;
    attackRange?: number;
    armor?: number;
    regen?: number;
    attackDamage?: number;
    damageOutPct?: number;
    lifestealPct?: number;
    // --- GameMode rules ---
    killGold?: number;
    bossKillGold?: number;
    waveHealPct?: number;
    extraReroll?: number;
}

export const RUN_OMENS: RunOmenDef[] = [
    {
        id: "omen_titan",
        name: "泰坦之握",
        desc: "攻击力 +25，护甲 +4。",
        weight: 10,
        attackDamage: 25,
        armor: 4,
    },
    {
        id: "omen_frenzy",
        name: "狂攻",
        desc: "造成伤害 +30%，攻击距离 +80。",
        weight: 8,
        damageOutPct: 30,
        attackRange: 80,
    },
    {
        id: "omen_wind",
        name: "风行",
        desc: "攻击速度 +20，移动速度 +40。",
        weight: 10,
        attackSpeed: 20,
        moveSpeed: 40,
    },
    {
        id: "omen_vampire",
        name: "血之渴望",
        desc: "攻击吸血 +8%，生命回复 +4/秒。",
        weight: 8,
        lifestealPct: 8,
        regen: 4,
    },
    {
        id: "omen_unyielding",
        name: "不屈",
        desc: "生命回复 +8/秒，护甲 +5。",
        weight: 10,
        regen: 8,
        armor: 5,
    },
    {
        id: "omen_greed",
        name: "拾金者",
        desc: "每次击杀 +3 金币，击杀 Boss 额外 +50 金币。",
        weight: 10,
        killGold: 3,
        bossKillGold: 50,
    },
    {
        id: "omen_feast",
        name: "盛宴",
        desc: "每清完一波，回复 12% 最大生命。",
        weight: 10,
        waveHealPct: 12,
    },
    {
        id: "omen_destiny",
        name: "命运宠儿",
        desc: "本局额外获得 1 次免费重抽。",
        weight: 8,
        extraReroll: 1,
    },
    {
        id: "omen_harvest",
        name: "丰收",
        desc: "每次击杀额外 +2 金币，每清完一波回复 5% 最大生命。",
        weight: 8,
        killGold: 2,
        waveHealPct: 5,
    },
    {
        id: "omen_eagle",
        name: "鹰眼",
        desc: "攻击距离 +120，攻击速度 +10。",
        weight: 10,
        attackRange: 120,
        attackSpeed: 10,
    },
];

export function findOmen(id: string): RunOmenDef | undefined {
    for (const o of RUN_OMENS) {
        if (o.id === id) return o;
    }
    return undefined;
}

export function rollOmen(rng: RandomSource): RunOmenDef {
    let total = 0;
    for (const o of RUN_OMENS) total += o.weight;
    let r = rng.next() * total;
    for (const o of RUN_OMENS) {
        r -= o.weight;
        if (r < 0) return o;
    }
    return RUN_OMENS[RUN_OMENS.length - 1];
}