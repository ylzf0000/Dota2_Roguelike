// Data-driven 20-wave table (Brodota-inspired): every batch has its own release
// time, unit, count, optional extra HP/damage % and optional behaviour archetype.
// Pure data + pure helpers (no Dota globals) so `npm test` can exercise it.
//
// Totals for waves 1..20 match the old quota curve (10 + 5*wave): 15, 20 … 110.
// Waves 21+ are generated procedurally (endless mode).

export type EnemyArchetype = "normal" | "dasher" | "turret" | "flyer" | "exploder";

export type BossTier = "none" | "normal" | "mini" | "final";

export interface WaveBatchDef {
    /** Seconds after wave start when this batch is released. */
    at: number;
    /** Unit name (must be a unit that GameMode.Precache precaches). */
    unit: string;
    count: number;
    /** Extra max-HP percentage on top of modifier_rogue_creep's wave scaling. */
    hpPct?: number;
    /** Extra outgoing-damage percentage on top of the wave scaling. */
    dmgPct?: number;
    /** Extra flat gold per kill (credited to the hero). */
    gold?: number;
    arch?: EnemyArchetype;
    /** Extra modifier_rogue_creep stacks on top of the wave number. */
    stackDelta?: number;
}

export interface WaveDef {
    wave: number;
    batches: WaveBatchDef[];
    boss: BossTier;
}

// Unit names (all present in EXTRA_CREEPS / base creep pools, so they are precached).
export const U = {
    melee: "npc_dota_creep_badguys_melee",
    ranged: "npc_dota_creep_badguys_ranged",
    gnoll: "npc_dota_neutral_gnoll_assassin",
    kobold: "npc_dota_neutral_kobold",
    satyr: "npc_dota_neutral_satyr_soulstealer",
    centaur: "npc_dota_neutral_centaur_outrunner",
    wildkin: "npc_dota_neutral_wildkin",
    mud: "npc_dota_neutral_mud_golem",
    furbolg: "npc_dota_neutral_polar_furbolg_ursa_warrior",
    ogre: "npc_dota_neutral_ogre_mauler",
    troll: "npc_dota_neutral_dark_troll",
    harpy: "npc_dota_neutral_harpy_storm",
    hellcaller: "npc_dota_neutral_satyr_hellcaller",
    thunder: "npc_dota_neutral_big_thunder_lizard",
    granite: "npc_dota_neutral_granite_golem",
    dragon: "npc_dota_neutral_black_dragon",
} as const;

/** All legal unit names in the wave table. */
export const WAVE_UNITS: string[] = [
    U.melee, U.ranged, U.gnoll, U.kobold, U.satyr, U.centaur, U.wildkin, U.mud, U.furbolg,
    U.ogre, U.troll, U.harpy, U.hellcaller, U.thunder, U.granite, U.dragon,
];

/** Default behaviour archetype of a unit when a batch does not override it. */
export function defaultArchetype(unit: string): EnemyArchetype {
    switch (unit) {
        case U.gnoll:
        case U.centaur:
            return "dasher";
        case U.kobold:
            return "exploder";
        case U.harpy:
            return "flyer";
        default:
            return "normal";
    }
}

/**
 * Boss tier by wave: every 5th wave is a hero boss; wave 10/30/50… is a mini
 * boss and wave 20/40/60… is the final boss of that block (bigger + tankier).
 */
export function bossTierFor(wave: number): BossTier {
    if (wave <= 0 || wave % 5 !== 0) return "none";
    if (wave % 20 === 0) return "final";
    if (wave % 10 === 0) return "mini";
    return "normal";
}

/** Total number of units in the plan (after any omen scaling). */
export function totalCount(def: WaveDef): number {
    let n = 0;
    for (const b of def.batches) n += b.count;
    return n;
}

/** Last release time (seconds after wave start) in the plan. */
export function latestSpawnTime(def: WaveDef): number {
    let t = 0;
    for (const b of def.batches) if (b.at > t) t = b.at;
    return t;
}

/**
 * Apply the run omen's "horde" bonus: every batch count is scaled by
 * (1 + hordePct/100), rounded, at least 1. Returns a new WaveDef.
 */
export function scaleWaveForOmen(def: WaveDef, hordePct: number): WaveDef {
    if (!hordePct) return def;
    const k = 1 + hordePct / 100;
    const batches: WaveBatchDef[] = [];
    for (const b of def.batches) {
        const copy: WaveBatchDef = { ...b, count: Math.max(1, Math.round(b.count * k)) };
        batches.push(copy);
    }
    return { wave: def.wave, batches, boss: def.boss };
}

function b(at: number, unit: string, count: number, extra?: Partial<WaveBatchDef>): WaveBatchDef {
    const out: WaveBatchDef = { at, unit, count };
    if (extra) {
        if (extra.hpPct !== undefined) out.hpPct = extra.hpPct;
        if (extra.dmgPct !== undefined) out.dmgPct = extra.dmgPct;
        if (extra.gold !== undefined) out.gold = extra.gold;
        if (extra.arch !== undefined) out.arch = extra.arch;
        if (extra.stackDelta !== undefined) out.stackDelta = extra.stackDelta;
    }
    return out;
}

const TURRET: Partial<WaveBatchDef> = { arch: "turret", hpPct: 40 };

function w(wave: number, batches: WaveBatchDef[]): WaveDef {
    return { wave, batches, boss: bossTierFor(wave) };
}

/** Explicit waves 1..20. */
export const WAVE_TABLE: WaveDef[] = [
    // 1 — 15: plain melee only, gentle ramp.
    w(1, [
        b(0, U.melee, 5), b(2, U.melee, 5), b(4, U.melee, 5),
    ]),
    // 2 — 20
    w(2, [
        b(0, U.melee, 5), b(2, U.melee, 5), b(4, U.melee, 5), b(6, U.melee, 5),
    ]),
    // 3 — 25: first ranged creeps.
    w(3, [
        b(0, U.melee, 6), b(2, U.melee, 6), b(4, U.ranged, 4), b(6, U.melee, 5), b(8, U.melee, 4),
    ]),
    // 4 — 30: first exploders (kobold) and dashers (gnoll).
    w(4, [
        b(0, U.melee, 6), b(2, U.kobold, 3), b(3, U.gnoll, 2), b(5, U.melee, 7), b(7, U.ranged, 6), b(9, U.melee, 6),
    ]),
    // 5 — 35: first hero boss (normal tier).
    w(5, [
        b(0, U.melee, 8), b(2, U.ranged, 5), b(4, U.kobold, 4), b(5, U.gnoll, 3), b(7, U.melee, 8), b(9, U.melee, 7),
    ]),
    // 6 — 40: first flyers (harpy), satyr + centaur dashers, mud golems.
    w(6, [
        b(0, U.melee, 8), b(2, U.harpy, 3), b(3, U.satyr, 4), b(5, U.centaur, 3), b(6, U.ranged, 6),
        b(8, U.melee, 8), b(10, U.mud, 4), b(10, U.melee, 4),
    ]),
    // 7 — 45: first stationary turrets (ranged creep archetype), wildkin.
    w(7, [
        b(0, U.melee, 8), b(2, U.ranged, 6), b(3, U.kobold, 4), b(5, U.gnoll, 3), b(6, U.wildkin, 4),
        b(8, U.ranged, 2, TURRET), b(9, U.melee, 9), b(10, U.centaur, 3), b(11, U.melee, 6),
    ]),
    // 8 — 50
    w(8, [
        b(0, U.melee, 9), b(2, U.harpy, 4), b(3, U.ogre, 4), b(5, U.ranged, 6), b(6, U.centaur, 3),
        b(7, U.kobold, 4), b(8, U.ranged, 2, TURRET), b(10, U.melee, 10), b(12, U.melee, 8),
    ]),
    // 9 — 55
    w(9, [
        b(0, U.melee, 10), b(2, U.ranged, 7), b(4, U.gnoll, 4), b(5, U.hellcaller, 4), b(6, U.ranged, 2, TURRET),
        b(7, U.kobold, 4), b(8, U.melee, 10), b(10, U.wildkin, 5), b(11, U.melee, 9),
    ]),
    // 10 — 60: MINI BOSS wave.
    w(10, [
        b(0, U.melee, 10), b(2, U.ranged, 7), b(3, U.harpy, 4), b(5, U.centaur, 4), b(6, U.ranged, 2, TURRET),
        b(7, U.melee, 10), b(8, U.ogre, 5), b(9, U.kobold, 4), b(10, U.melee, 8), b(11, U.melee, 6),
    ]),
    // 11 — 65
    w(11, [
        b(0, U.melee, 10), b(2, U.troll, 5), b(3, U.ranged, 7), b(5, U.gnoll, 4), b(6, U.ranged, 3, TURRET),
        b(7, U.kobold, 4), b(8, U.melee, 10), b(9, U.harpy, 4), b(10, U.melee, 10), b(12, U.melee, 8),
    ]),
    // 12 — 70: thunder lizards
    w(12, [
        b(0, U.melee, 12), b(2, U.ranged, 8), b(3, U.thunder, 3, { hpPct: 20 }), b(4, U.ranged, 3, TURRET),
        b(5, U.centaur, 4), b(6, U.kobold, 5), b(7, U.hellcaller, 5), b(8, U.melee, 10), b(9, U.harpy, 5),
        b(10, U.melee, 8), b(12, U.melee, 7),
    ]),
    // 13 — 75
    w(13, [
        b(0, U.melee, 12), b(2, U.ranged, 8), b(3, U.ogre, 5), b(4, U.ranged, 3, TURRET), b(5, U.gnoll, 4),
        b(6, U.kobold, 5), b(8, U.melee, 12), b(9, U.harpy, 5), b(10, U.troll, 5), b(11, U.melee, 10), b(12, U.melee, 6),
    ]),
    // 14 — 80
    w(14, [
        b(0, U.melee, 12), b(1, U.ranged, 9), b(3, U.ranged, 3, TURRET), b(4, U.thunder, 4, { hpPct: 10 }),
        b(5, U.centaur, 5), b(6, U.hellcaller, 5), b(7, U.kobold, 5), b(8, U.melee, 12), b(9, U.harpy, 6),
        b(10, U.melee, 12), b(11, U.melee, 7),
    ]),
    // 15 — 85: boss (normal)
    w(15, [
        b(0, U.melee, 13), b(1, U.ranged, 9), b(3, U.granite, 2, { hpPct: 20 }), b(4, U.ranged, 3, TURRET),
        b(5, U.gnoll, 5), b(6, U.kobold, 5), b(8, U.melee, 12), b(9, U.harpy, 6), b(10, U.troll, 5),
        b(11, U.melee, 12), b(12, U.melee, 13),
    ]),
    // 16 — 90: black dragons
    w(16, [
        b(0, U.melee, 14), b(1, U.ranged, 9), b(3, U.dragon, 2, { hpPct: 30 }), b(4, U.ranged, 4, TURRET),
        b(5, U.centaur, 5), b(6, U.hellcaller, 6), b(7, U.kobold, 6), b(8, U.melee, 12), b(9, U.harpy, 5),
        b(10, U.melee, 12), b(11, U.thunder, 3), b(12, U.ogre, 4), b(13, U.melee, 8),
    ]),
    // 17 — 95
    w(17, [
        b(0, U.melee, 14), b(1, U.ranged, 10), b(3, U.ranged, 4, TURRET), b(4, U.gnoll, 5), b(5, U.hellcaller, 6),
        b(6, U.kobold, 6), b(7, U.dragon, 2, { hpPct: 40 }), b(8, U.melee, 14), b(9, U.harpy, 6), b(10, U.troll, 6),
        b(11, U.melee, 12), b(12, U.granite, 3), b(13, U.melee, 7),
    ]),
    // 18 — 100
    w(18, [
        b(0, U.melee, 15), b(1, U.ranged, 10), b(3, U.ranged, 4, TURRET), b(4, U.centaur, 6), b(5, U.hellcaller, 6),
        b(6, U.kobold, 6), b(7, U.thunder, 4), b(8, U.dragon, 2), b(9, U.melee, 15), b(10, U.harpy, 6),
        b(11, U.troll, 6), b(12, U.melee, 12), b(13, U.granite, 3), b(14, U.melee, 5),
    ]),
    // 19 — 105
    w(19, [
        b(0, U.melee, 15), b(1, U.ranged, 10), b(2, U.ranged, 5, TURRET), b(3, U.gnoll, 6), b(4, U.hellcaller, 6),
        b(5, U.kobold, 6), b(6, U.thunder, 4), b(7, U.dragon, 2), b(8, U.melee, 15), b(9, U.harpy, 7),
        b(10, U.ogre, 6), b(11, U.melee, 13), b(12, U.granite, 3), b(13, U.melee, 7),
    ]),
    // 20 — 110: FINAL BOSS wave of the block.
    w(20, [
        b(0, U.melee, 14), b(1, U.ranged, 11), b(3, U.ranged, 5, TURRET), b(4, U.centaur, 6), b(5, U.hellcaller, 7),
        b(6, U.kobold, 7), b(7, U.thunder, 4), b(8, U.dragon, 3), b(9, U.melee, 15), b(10, U.harpy, 7),
        b(11, U.troll, 6), b(12, U.granite, 3), b(13, U.melee, 14), b(14, U.melee, 8),
    ]),
];

/** Procedural endless plan for waves 21+. */
function endlessWave(wave: number): WaveDef {
    const total = 110 + (wave - 20) * 8;
    const cyc: Array<{ unit: string; arch?: EnemyArchetype; extra?: Partial<WaveBatchDef> }> = [
        { unit: U.melee }, { unit: U.ranged }, { unit: U.ranged, arch: "turret", extra: { hpPct: 40 } },
        { unit: U.gnoll }, { unit: U.hellcaller }, { unit: U.kobold }, { unit: U.thunder, extra: { hpPct: 10 } },
        { unit: U.dragon, extra: { hpPct: 30 } }, { unit: U.melee }, { unit: U.harpy }, { unit: U.troll },
        { unit: U.granite, extra: { hpPct: 20 } }, { unit: U.melee }, { unit: U.centaur }, { unit: U.ogre },
    ];
    const batches: WaveBatchDef[] = [];
    let remaining = total;
    let at = 0;
    let i = wave % cyc.length;
    while (remaining > 0) {
        const c = cyc[i % cyc.length];
        const count = Math.min(remaining, 7 + (i % 4));
        const extra: Partial<WaveBatchDef> = c.extra ? { ...c.extra } : {};
        if (c.arch) extra.arch = c.arch;
        // Endless waves slowly raise the per-batch bonus HP/damage.
        const k = Math.floor((wave - 21) / 5) * 10;
        if (k > 0) {
            extra.hpPct = (extra.hpPct ?? 0) + k;
            extra.dmgPct = (extra.dmgPct ?? 0) + k;
        }
        batches.push(b(Math.round(at * 10) / 10, c.unit, count, extra));
        remaining -= count;
        i += 1;
        at += i % 3 === 0 ? 1.5 : 1;
    }
    return { wave, batches, boss: bossTierFor(wave) };
}

/** Wave plan for any wave number (1-based). */
export function waveDefFor(wave: number): WaveDef {
    if (wave >= 1 && wave <= WAVE_TABLE.length) return WAVE_TABLE[wave - 1];
    return endlessWave(Math.max(1, wave));
}