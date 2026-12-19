/**
 * Roguelike upgrade definitions.
 *
 * Each upgrade maps 1:1 to a persistent modifier (see modifiers/rogue_modifiers.ts)
 * whose stack count is the upgrade level. Descriptions are sent to the client in
 * the offer event, so they live here only.
 */

export interface UpgradeDef {
    id: string;
    name: string;
    desc: string;
    maxLevel: number;
    /** 0 = common, 1 = rare, 2 = epic. */
    rarity: number;
    modifier: string;
    /** Panorama icon path (s2r://…) shown in the HUD list / offer cards. */
    icon: string;
    /** Unique upgrades: only offered in the opening draft, never in wave offers. */
    unique?: boolean;
}

export const MAX_UPGRADE_LEVEL = 5;

export const UPGRADES: UpgradeDef[] = [
    {
        id: "damage",
        icon: "s2r://panorama/images/items/broadsword_png.vtex",
        name: "巨力",
        desc: "攻击力 +12/级。满级进化：再 +30 攻击力。",
        maxLevel: MAX_UPGRADE_LEVEL,
        rarity: 0,
        modifier: "modifier_rogue_damage",
    },
    {
        id: "attackspeed",
        icon: "s2r://panorama/images/spellicons/furbolg_enrage_attack_speed_png.vtex",
        name: "迅捷",
        desc: "攻击速度 +20/级。满级进化：再 +40 攻击速度，并突破攻速上限。",
        maxLevel: MAX_UPGRADE_LEVEL,
        rarity: 0,
        modifier: "modifier_rogue_attackspeed",
    },
    {
        id: "movespeed",
        icon: "s2r://panorama/images/items/boots_png.vtex",
        name: "疾风",
        desc: "移动速度 +20/级。满级进化：再 +40 移动速度，并突破移速上限。",
        maxLevel: MAX_UPGRADE_LEVEL,
        rarity: 0,
        modifier: "modifier_rogue_movespeed",
    },
    {
        id: "health",
        icon: "s2r://panorama/images/spellicons/magnus_strength_of_joelrak_png.vtex",
        name: "体魄",
        desc: "最大生命 +120/级。满级进化：额外获得 +8 生命回复/秒。",
        maxLevel: MAX_UPGRADE_LEVEL,
        rarity: 0,
        modifier: "modifier_rogue_health",
    },
    {
        id: "regen",
        icon: "s2r://panorama/images/spellicons/health_regen_png.vtex",
        name: "再生",
        desc: "生命回复 +4/秒/级。满级进化：再 +5 生命回复/秒。",
        maxLevel: MAX_UPGRADE_LEVEL,
        rarity: 1,
        modifier: "modifier_rogue_regen",
    },
    {
        id: "armor",
        icon: "s2r://panorama/images/spellicons/shredder_reactive_armor_png.vtex",
        name: "铁甲",
        desc: "护甲 +3/级。满级进化：再 +10 护甲与 +15% 魔法抗性。",
        maxLevel: MAX_UPGRADE_LEVEL,
        rarity: 1,
        modifier: "modifier_rogue_armor",
    },
    {
        id: "range",
        icon: "s2r://panorama/images/spellicons/sniper_take_aim_png.vtex",
        name: "鹰眼",
        desc: "攻击距离 +80/级。满级进化：再 +150 攻击距离。",
        maxLevel: MAX_UPGRADE_LEVEL,
        rarity: 1,
        modifier: "modifier_rogue_range",
    },
    {
        id: "crit",
        icon: "s2r://panorama/images/spellicons/giant_wolf_critical_strike_png.vtex",
        name: "致命",
        desc: "暴击率 +8%/级（暴击 200% 伤害）。满级进化：暴击伤害提升至 300%。",
        maxLevel: MAX_UPGRADE_LEVEL,
        rarity: 1,
        modifier: "modifier_rogue_crit",
    },
    {
        id: "lifesteal",
        icon: "s2r://panorama/images/spellicons/leoric_lifesteal_aura_png.vtex",
        name: "嗜血",
        desc: "攻击吸血 +5%/级。满级进化：再 +5% 吸血，每次攻击额外回复 1% 最大生命。",
        maxLevel: MAX_UPGRADE_LEVEL,
        rarity: 2,
        modifier: "modifier_rogue_lifesteal",
    },
    {
        id: "splash",
        icon: "s2r://panorama/images/spellicons/dragon_knight_splash_png.vtex",
        name: "分裂",
        desc: "攻击对目标周围造成 25% 溅射伤害（范围 250）/级。满级进化：范围 400，溅射 +15%。",
        maxLevel: MAX_UPGRADE_LEVEL,
        rarity: 2,
        modifier: "modifier_rogue_splash",
    },
    {
        id: "chain",
        icon: "s2r://panorama/images/spellicons/harpy_storm_chain_lightning_png.vtex",
        name: "连锁闪电",
        desc: "每 4 次攻击向 2 个敌人释放闪电（伤害 60+35/级；身边没有其他敌人时电击当前目标）。满级进化：4 个目标、伤害 +50%。",
        maxLevel: MAX_UPGRADE_LEVEL,
        rarity: 2,
        modifier: "modifier_rogue_chain",
    },
    {
        id: "burn",
        icon: "s2r://panorama/images/spellicons/clinkz_burning_barrage_png.vtex",
        name: "灼烧",
        desc: "攻击点燃目标 3 秒，每秒 16 魔法伤害/级。满级进化：持续 5 秒、伤害 +50%。",
        maxLevel: MAX_UPGRADE_LEVEL,
        rarity: 2,
        modifier: "modifier_rogue_burn",
    },
    // --- Unique opening-draft upgrades (pick ONE at the start of a run) ---
    {
        id: "unique_shrapnel",
        icon: "s2r://panorama/images/spellicons/sniper_shrapnel_png.vtex",
        name: "散弹",
        desc: "独特强化（可升级）：攻击有 20% 概率在目标处降下榴霰弹。伤害/范围跟随【榴霰弹】技能等级（未学=1级的一半）。每级：触发率 +3%、伤害 +20%、范围 +8%。",
        maxLevel: MAX_UPGRADE_LEVEL,
        rarity: 2,
        modifier: "modifier_rogue_u_shrapnel",
        unique: true,
    },
    {
        id: "unique_assassinate",
        icon: "s2r://panorama/images/spellicons/sniper_assassinate_png.vtex",
        name: "暗杀",
        desc: "独特强化（可升级）：攻击有 25% 概率触发暗杀。伤害跟随【暗杀】技能等级（未学=1级的一半）。每级：触发率 +3%、伤害 +20%。",
        maxLevel: MAX_UPGRADE_LEVEL,
        rarity: 2,
        modifier: "modifier_rogue_u_assassinate",
        unique: true,
    },
    {
        id: "unique_split",
        icon: "s2r://panorama/images/spellicons/medusa_split_shot_png.vtex",
        name: "分裂箭",
        desc: "独特强化（可升级）：每次攻击同时射向目标附近另外 2 个敌人，造成 55% 伤害。每级：伤害 +5%，Lv3 / Lv5 再各 +1 个目标（最多 4 个）。",
        maxLevel: MAX_UPGRADE_LEVEL,
        rarity: 2,
        modifier: "modifier_rogue_u_split",
        unique: true,
    },
    {
        id: "assassinate_aoe",
        icon: "s2r://panorama/images/spellicons/sniper_assassinate_png.vtex",
        name: "范围处决",
        desc: "暗杀爆炸：被【暗杀】命中的敌人周围 550 码内的其它敌人也受到同等伤害。对自带的【暗杀】技能和独特强化的被动暗杀都生效。",
        maxLevel: 1,
        rarity: 2,
        modifier: "modifier_rogue_assassinate_aoe",
    },
];

export function findUpgrade(id: string): UpgradeDef | undefined {
    for (const def of UPGRADES) {
        if (def.id === id) return def;
    }
    return undefined;
}

/**
 * Human-readable summary of the CURRENT effect of an upgrade at a given level
 * (sent to the HUD "已选强化" list so the player does not have to add it up).
 */
export function upgradeEffectText(id: string, lvl: number): string {
    if (lvl <= 0) return "";
    const evolved = lvl >= MAX_UPGRADE_LEVEL;
    switch (id) {
        case "damage":
            return "攻击 +" + (lvl * 12 + (evolved ? 30 : 0));
        case "attackspeed":
            return "攻速 +" + (lvl * 20 + (evolved ? 40 : 0)) + (evolved ? " · 破上限" : "");
        case "movespeed":
            return "移速 +" + (lvl * 20 + (evolved ? 40 : 0)) + (evolved ? " · 破上限" : "");
        case "health":
            return "生命 +" + (lvl * 120) + (evolved ? " · 回血+8/s" : "");
        case "regen":
            return "回血 +" + (lvl * 4 + (evolved ? 5 : 0)) + "/s";
        case "armor":
            return "护甲 +" + (lvl * 3 + (evolved ? 10 : 0)) + (evolved ? " · 魔抗+15%" : "");
        case "range":
            return "射程 +" + (lvl * 80 + (evolved ? 150 : 0));
        case "crit":
            return "暴击 " + (lvl * 8) + "% · ×" + (evolved ? 300 : 200) + "%";
        case "lifesteal":
            return "吸血 " + (lvl * 5 + (evolved ? 5 : 0)) + "%" + (evolved ? " · 击回1%" : "");
        case "splash":
            return "溅射 " + (lvl * 25 + (evolved ? 15 : 0)) + "% · " + (evolved ? 400 : 250) + "范围";
        case "chain":
            return "每4击 电" + (evolved ? 4 : 2) + "个 · " + Math.round((60 + 35 * lvl) * (evolved ? 1.5 : 1)) + "伤";
        case "burn":
            return "点燃 " + (evolved ? 5 : 3) + "s · " + Math.round(16 * lvl * (evolved ? 1.5 : 1)) + "/s";
        case "unique_shrapnel":
            return "触发 " + (20 + 3 * (lvl - 1)) + "% · 伤×" + (1 + 0.2 * (lvl - 1)).toFixed(2);
        case "unique_assassinate":
            return "触发 " + (25 + 3 * (lvl - 1)) + "% · 伤×" + (1 + 0.2 * (lvl - 1)).toFixed(2);
        case "unique_split":
            return "分裂 " + (2 + Math.floor((lvl - 1) / 2)) + "个 · " + Math.round((0.55 + 0.05 * (lvl - 1)) * 100) + "%伤";
        case "assassinate_aoe":
            return "暗杀范围化 · 550 半径 · 同等伤害";
    }
    return "";
}
