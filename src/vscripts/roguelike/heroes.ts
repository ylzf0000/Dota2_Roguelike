/**
 * Playable hero roster (pure data, unit-tested).
 *
 * Sniper keeps the original ranged/auto-shot identity; Juggernaut is the
 * melee bruiser; Phantom Assassin is the agile melee assassin with evasion and
 * crit. Each hero has its own base modifier, skill plan and exclusive styles.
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
    {
        id: "phantom_assassin",
        heroName: "npc_dota_hero_phantom_assassin",
        name: "幻影刺客",
        role: "近战",
        desc: "近战刺杀。自带窒息匕首、幻影突袭、魅影闪避、恩赐解脱；基础强化：+180 生命、+16 攻击、+3 护甲、+4 回血/秒，自带 8% 闪避。流派：撒币飞刀 / 暗影突袭 / 魅影硬刚 / 玻璃大炮。",
        melee: true,
        icon: "s2r://panorama/images/spellicons/phantom_assassin_coup_de_grace_png.vtex",
        baseModifier: "modifier_rogue_base_assassin",
        // Current Dota 2 PA: `phantom_assassin_immaterial` is the 4-level evasion
        // passive (30/40/50/50%), while `phantom_assassin_blur` is a 1-level
        // active fade/invisibility. Level the evasion passive first.
        skillOrder: [
            "phantom_assassin_immaterial",     // 1 (evasion 30%)
            "phantom_assassin_stifling_dagger",// 2
            "phantom_assassin_immaterial",     // 3 (40%)
            "phantom_assassin_phantom_strike", // 4
            "phantom_assassin_immaterial",     // 5 (50%)
            "phantom_assassin_coup_de_grace",  // 6 (ult 1)
            "phantom_assassin_immaterial",     // 7 (50%, max)
            "phantom_assassin_stifling_dagger",// 8
            "phantom_assassin_stifling_dagger",// 9
            "phantom_assassin_stifling_dagger",// 10 (max)
            "phantom_assassin_phantom_strike", // 11
            "phantom_assassin_coup_de_grace",  // 12 (ult 2)
            "phantom_assassin_phantom_strike", // 13
            "phantom_assassin_phantom_strike", // 14 (max)
            "",                                // 15 talent
            "",                                // 16 talent
            "",                                // 17 talent
            "phantom_assassin_coup_de_grace",  // 18 (ult 3)
            "",                                // 19+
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