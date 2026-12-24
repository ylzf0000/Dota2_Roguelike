/**
 * Playable hero roster (pure data, unit-tested).
 *
 * Sniper keeps the original ranged/auto-shot identity; Juggernaut is the
 * melee option: tankier base buff, sustain from attacks, and a melee upgrade
 * pool (whirlwind / blood slash + the shared split strike).
 */
export interface HeroDef {
    id: string;
    /** Native Dota hero key (custom games can only override existing heroes). */
    heroName: string;
    name: string;
    /** One-line fantasy shown on the hero draft card. */
    desc: string;
    /** 近战 / 远程 */
    role: string;
    melee: boolean;
    icon: string;
    /** Base modifier added at run start (modifier_rogue_base / modifier_rogue_base_melee). */
    baseModifier: string;
    /** Auto-learn order (also the exact list reset when a run restarts). */
    skillOrder: string[];
}

export const HEROES: HeroDef[] = [
    {
        id: "sniper",
        heroName: "npc_dota_hero_sniper",
        name: "狙击手",
        role: "远程",
        desc: "远程自动射击。自带榴霰弹、瞄准、暗杀；流派：处决狙击 / 弹幕风暴 / 烈焰炮台。",
        melee: false,
        icon: "s2r://panorama/images/spellicons/sniper_assassinate_png.vtex",
        baseModifier: "modifier_rogue_base",
        skillOrder: [
            "sniper_shrapnel", "sniper_shrapnel", "sniper_shrapnel", "sniper_shrapnel",
            "sniper_take_aim", "sniper_assassinate", "sniper_take_aim", "sniper_headshot",
            "sniper_take_aim", "sniper_take_aim", "sniper_assassinate", "sniper_headshot",
            "sniper_headshot", "sniper_assassinate", "sniper_headshot",
        ],
    },
    {
        id: "juggernaut",
        heroName: "npc_dota_hero_juggernaut",
        name: "剑圣",
        role: "近战",
        desc: "近战高爆发。自带剑刃风暴、治疗守卫、剑舞、无敌斩；基础强化：+250 生命、+20 攻击、+4 护甲、+4 回血/秒，普攻吸血 12%。",
        melee: true,
        icon: "s2r://panorama/images/spellicons/juggernaut_blade_fury_png.vtex",
        baseModifier: "modifier_rogue_base_melee",
        /** Exact per-level point plan (index 0 = hero level 1). "" = leave the point for talents. */
        skillOrder: [
            "juggernaut_blade_fury",      // 1
            "juggernaut_blade_dance",     // 2
            "juggernaut_blade_fury",      // 3
            "juggernaut_healing_ward",    // 4
            "juggernaut_blade_fury",      // 5
            "juggernaut_omni_slash",      // 6 (ult 1)
            "juggernaut_blade_fury",      // 7
            "juggernaut_blade_dance",     // 8
            "juggernaut_healing_ward",    // 9
            "juggernaut_blade_dance",     // 10
            "juggernaut_healing_ward",    // 11
            "juggernaut_omni_slash",      // 12 (ult 2)
            "juggernaut_blade_dance",     // 13
            "juggernaut_healing_ward",    // 14
            "",                           // 15 talent
            "",                           // 16 talent
            "",                           // 17 talent
            "juggernaut_omni_slash",      // 18 (ult 3)
            "",                           // 19+
        ],
    },
];

export function findHero(id: string): HeroDef | undefined {
    for (const h of HEROES) {
        if (h.id === id) return h;
    }
    return undefined;
}

export function defaultHero(): HeroDef {
    return HEROES[0];
}