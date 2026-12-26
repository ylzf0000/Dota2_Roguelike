import { reloadable } from "./lib/tstl-utils";
import { UPGRADES, UpgradeDef, findUpgrade, upgradeEffectText, upgradeDesc, buildCodex } from "./roguelike/upgrades";
// Side-effect import: registers every modifier with LinkLuaModifier.
import { fxAssassinateBeam, fireAssassinateBolt, consumeCritHit, scaleProcDamage } from "./modifiers/rogue_modifiers";
import { Rng } from "./roguelike/rng";
import {
    MAX_SKILL_LEVEL,
    MAX_SKILL_SLOTS,
    OwnedSkill,
    SKILLS,
    SupplyOfferCard,
    applySkillPick,
    findSkill,
    offerHasSkillCard,
    ownedSkillLevel,
    rollSupplyOffer,
} from "./roguelike/skills";
import { RunOmenDef, rollOmen } from "./roguelike/run_events";
import { SHOP_ITEMS } from "./roguelike/shop_catalog";
import { ShopRollItem } from "./roguelike/shop_meta";
import { buildShopPool, favoredShopTags, rollShopStock } from "./roguelike/shop_roll";
import { MythicRecipe, findMythicRecipe, injectRecipeCards } from "./roguelike/recipes";
import { RUN_STYLES, RunStyleDef, findRunStyleByUnique, stylesForHero } from "./roguelike/styles";
import { HEROES, HeroDef, defaultHero, findHero } from "./roguelike/heroes";
import { RUN_CONTRACTS, RunContractDef, findContract } from "./roguelike/contracts";
import { DIFFICULTIES, DifficultyDef, defaultDifficulty, difficultyRamp, findDifficulty } from "./roguelike/difficulty";
import {
    EnemyArchetype,
    BossTier,
    WaveDef,
    WAVE_UNITS,
    waveDefFor,
    scaleWaveForOmen,
    totalCount,
    bossTierFor,
    defaultArchetype,
} from "./roguelike/wave_table";

declare function type(this: void, value: unknown): string;
declare function GetSystemTimeMS(this: void): number;
declare function SpawnEntityFromTableSynchronous(
    this: void,
    tableName: string,
    table: Record<string, unknown>
): CBaseEntity | undefined;

declare global {
    interface CDOTAGameRules {
        Addon: GameMode;
    }
}

// Sniper key; its cosmetics are attached in game/scripts/npc/npc_heroes_custom.txt
// (custom games can only override existing heroes, not add new hero keys).
const HERO_NAME = "npc_dota_hero_sniper";
// ---------------------------------------------------------------------------
// Phantom Assassin "Manifold Paradox" (Arcana) custom look.
// The official Arcana is TWO separate models:
//   1. body   models/heroes/phantom_assassin/pa_arcana.vmdl
//   2. weapon models/heroes/phantom_assassin/pa_arcana_weapons.vmdl
//      (ItemDef 7247's model_player: a pair of crescent blades bone-merged
//       onto weapon0_0 / weapon_L).
// Draft-created heroes come from ReplaceHeroWith, which bypasses
// npc_heroes_custom.txt and spawns the base hero's default "dota_item_wearable"
// pieces (stock PA scythe, daggers, head, shoulders, cape). Those stock
// wearables used to overlap the Arcana model and were what the player saw as
// "still the normal scythe". We therefore:
//   - remove PA's stock weapon/daggers/shoulders/cape entities at runtime,
//   - KEEP phantom_assassin_helmet.vmdl: that stock "helmet" wearable is the
//     head/face mesh; pa_arcana.vmdl only contains the body/crown, so removing
//     it makes PA headless,
//   - spawn pa_arcana_weapons.vmdl as a prop_dynamic parented with
//     SetParent(hero, "!bonemerge") so it follows the hero's weapon bones,
//   - suppress the client-side loadout wearables layer with the replicated
//     convar (so no second stock weapon appears from the player's profile).
// Blade flame particles are attached to attach_attack1 / attach_attack2,
// which are children of the Arcana weapon bones, so the fire rides the blades.
// Do NOT spawn extra costume props (helmet/shoulders/cape): those duplicated
// the outfit with giant misaligned shells.
// ---------------------------------------------------------------------------
const PA_ARCANA_MODEL = "models/heroes/phantom_assassin/pa_arcana.vmdl";
const PA_ARCANA_WEAPON_MODEL = "models/heroes/phantom_assassin/pa_arcana_weapons.vmdl";
const PA_ARCANA_IDLE_SEQ = "arcana_idle";
/** Base PA wearable entities to remove; keep the stock head/face model so PA is not headless. */
const PA_STOCK_HEAD_MODEL = "models/heroes/phantom_assassin/phantom_assassin_helmet.vmdl";
const PA_STOCK_WEARABLE_MODELS = [
    "models/heroes/phantom_assassin/phantom_assassin_weapon.vmdl",
    "models/heroes/phantom_assassin/phantom_assassin_daggers.vmdl",
    "models/heroes/phantom_assassin/phantom_assassin_shoulders.vmdl",
    "models/heroes/phantom_assassin/phantom_assassin_cape.vmdl",
];
/**
 * The official blade/ambient systems read their bone snapshot from CP6
 * (m_nSnapshotControlPoint = 6): the weapon model for the blades, the hero for the
 * body. Without it the snapshot has no source and the fire collapses into a blob
 * beside the blade (what the player saw in a normal, non-tools game).
 */
const PA_ARCANA_SNAPSHOT_CP6 = true;

/** Replicated convars that turn off the client-side player-loadout wearables layer. */
interface ConVarApi {
    SetBool(this: ConVarApi, name: string, value: boolean): void;
    GetBool(this: ConVarApi, name: string): boolean;
}
declare const Convars: ConVarApi;
function suppressClientsideWearables(): void {
    for (const name of ["dota_wearables_clientside", "dota_clientside_wearables"]) {
        try {
            Convars.SetBool(name, false);
        } catch (_e) {
            // convar not present on this build; the other name may still work
        }
    }
}
/** Blue-violet shadow aura around PA (visible at gameplay camera distance). */
/**
 * Official Manifold Paradox blade flame systems (snapshot-driven, CP26 = Arcana style 2 fire mode).
 * The stock files are copied to particles/pa_arcana_official/ with internal child paths rewritten.
 * The official CP4 pre-emission operators are kept intact: they are what snap the snapshot basis
 * onto the weapon, which keeps the fire hugging the crescent blades instead of trailing off them.
 * Lua still drives CP0 (attachment position + rotation) and CP4 rotation every tick so the flame
 * follows the animated weapon bones.
 */
const PA_ARCANA_OFFICIAL_BLADE_L = "particles/pa_arcana_official/pa_arcana_blade_ambient_a.vpcf";
const PA_ARCANA_OFFICIAL_BLADE_R = "particles/pa_arcana_official/pa_arcana_blade_ambient_b.vpcf";
/** Official Manifold Paradox whole-body ambient: hand/leg fire ribbons + body embers (CP0..3 follow limbs). */
const PA_ARCANA_OFFICIAL_AMBIENT = "particles/pa_arcana_official/pa_arcana_elder_ambient.vpcf";
const PLAYER_ID: PlayerID = 0;
const TICK = 0.25;
/** Every 5th wave is a hero boss wave (the wave table decides the boss tier). */
const BOSS_EVERY = 5;
const MAX_ALIVE = 120;
const ARENA_HALF = 5000;
/** Spawn ring cap (radial): keeps every spawn inside the flat arena floor, away from the cliff rim. */
const SPAWN_RADIUS_MAX = 1600;
/**
 * Playable cap for the hero. The compact arena (Session 56) has 48 rock
 * monoliths at R=2225 whose inner faces start around r=2080; they have no nav
 * collision, so the hero is clamped radially just in front of them.
 */
const ARENA_BOUND_RADIUS = 2000;

interface EnemyInfo {
    unit: CDOTA_BaseNPC;
    boss: boolean;
    /** Display name (hero bosses and hero elites). */
    bossName?: string;
    /** Signature skill of a hero boss / hero elite: "nova" | "pull" | "summon". */
    bossSkill?: string;
    /** Hero elite: an oversized Dota hero that shows up inside normal waves. */
    heroElite?: boolean;
    /** Boss tier (only for real hero bosses): mini (W10/30…) or final (W20/40…). */
    bossTier?: BossTier;
    /** Behaviour archetype from the wave table (undefined = classic chase/attack). */
    arch?: EnemyArchetype;
    /** Flat bonus gold credited when the hero kills this unit. */
    gold?: number;
    /** Shared cooldown for the archetype ability (dasher dash / turret shot). */
    skillCd?: number;
    /** Exploder: seconds left on the fuse (undefined = not triggered yet). */
    fuse?: number;
    /** Turret: telegraphed blast position + remaining delay. */
    turretX?: number;
    turretY?: number;
    turretDelay?: number;
    /** Native Dota ability kit of a hero boss / hero elite (real casts, not just auto-attacks). */
    kit?: BossAbilityDef[];
    /** Rotation cursor into `kit`. */
    skillIdx?: number;
    /** runTime until which chase orders are paused (cast point / channel in progress). */
    castUntil?: number;
    /** True once a kit ability failed to load (missing key) → fall back to the scripted skill. */
    kitBroken?: boolean;
}

type BossAbilityKind = "no_target" | "target" | "point";

/** One native Dota ability a hero boss / hero elite casts on the player hero. */
interface BossAbilityDef {
    /** Native Dota ability key (e.g. "lina_dragon_slave"). */
    name: string;
    /** Chinese display name for logs. */
    label: string;
    kind: BossAbilityKind;
    /** Max ability level assigned (actual level is capped by wave — see tryBossAbility). */
    level: number;
    /** Max distance from the boss to the hero for the order to be issued. */
    range: number;
    /** Seconds to pause chase/attack orders after issuing (cast point / channel). */
    lock?: number;
}

/** Per-batch spawn modifiers coming from the wave table. */
interface SpawnOpts {
    hpPct?: number;
    dmgPct?: number;
    gold?: number;
    arch?: EnemyArchetype;
    stackDelta?: number;
}

interface HeroBossDef {
    hero: string;
    name: string;
    /** Fallback scripted skill used only when the native kit cannot be loaded/cast. */
    skill: string;
    /** Native Dota abilities this boss rotates through every 5s. */
    kit: BossAbilityDef[];
}

/** Every 5 waves: a real Dota hero shows up as the boss (rotates), casting real abilities. */
const HERO_BOSSES: HeroBossDef[] = [
    {
        hero: "npc_dota_hero_axe", name: "斧王", skill: "nova",
        kit: [
            { name: "axe_battle_hunger", label: "战斗饥渴", kind: "target", level: 4, range: 850 },
            { name: "axe_berserkers_call", label: "狂战士之吼", kind: "no_target", level: 4, range: 330 },
            { name: "axe_culling_blade", label: "淘汰之刃", kind: "target", level: 2, range: 150 },
        ],
    },
    {
        hero: "npc_dota_hero_lina", name: "莉娜", skill: "nova",
        kit: [
            { name: "lina_dragon_slave", label: "龙破斩", kind: "point", level: 4, range: 800 },
            { name: "lina_light_strike_array", label: "光击阵", kind: "point", level: 4, range: 700 },
            { name: "lina_laguna_blade", label: "神灭斩", kind: "target", level: 2, range: 800 },
        ],
    },
    {
        hero: "npc_dota_hero_pudge", name: "帕吉", skill: "pull",
        kit: [
            { name: "pudge_meat_hook", label: "肉钩", kind: "point", level: 4, range: 1100 },
            { name: "pudge_dismember", label: "肢解", kind: "target", level: 2, range: 150, lock: 3.2 },
        ],
    },
    {
        hero: "npc_dota_hero_nevermore", name: "影魔", skill: "nova",
        kit: [
            { name: "nevermore_shadowraze1", label: "毁灭阴影·近", kind: "no_target", level: 4, range: 230 },
            { name: "nevermore_shadowraze2", label: "毁灭阴影·中", kind: "no_target", level: 4, range: 470 },
            { name: "nevermore_shadowraze3", label: "毁灭阴影·远", kind: "no_target", level: 4, range: 720 },
            { name: "nevermore_requiem", label: "魂之挽歌", kind: "no_target", level: 1, range: 650, lock: 2.0 },
        ],
    },
    {
        hero: "npc_dota_hero_drow_ranger", name: "卓尔游侠", skill: "summon",
        kit: [
            { name: "drow_ranger_wave_of_silence", label: "狂风", kind: "point", level: 4, range: 900 },
            { name: "drow_ranger_multishot", label: "多重射击", kind: "point", level: 4, range: 950, lock: 1.8 },
        ],
    },
    {
        hero: "npc_dota_hero_faceless_void", name: "虚空假面", skill: "nova",
        kit: [
            { name: "faceless_void_time_walk", label: "时间漫游", kind: "point", level: 4, range: 600 },
            { name: "faceless_void_time_dilation", label: "时间膨胀", kind: "no_target", level: 4, range: 750 },
            { name: "faceless_void_chronosphere", label: "时间结界", kind: "point", level: 1, range: 500 },
        ],
    },
];
/** Hero bosses and hero elites are both scaled up so they loom over the arena. */
const BOSS_SCALE = 1.9;
/** Mini boss (every 10th wave) and final boss (every 20th wave) are even bigger. */
const BOSS_SCALE_MINI = 2.1;
const BOSS_SCALE_FINAL = 2.35;
/** Extra modifier_rogue_creep stacks on top of the wave for hero bosses (bigger HP/damage). */
const BOSS_EXTRA_STACKS = 8;
const BOSS_EXTRA_STACKS_MINI = 12;
const BOSS_EXTRA_STACKS_FINAL = 18;
/**
 * Hero elites / bosses are real Dota heroes with small base HP pools (~600-1100),
 * and the creep exponential scaling (0.10 × 1.18^(stack-1)) leaves early ones
 * paper-thin (W5 Axe ≈ 510 HP, W2 elite ≈ 180 HP) — they died before their first
 * ability cast. Boost their HP up to a target multiple of base HP through the
 * extraHpPct hook; once the exponential curve exceeds the target it takes over.
 * The final boss keeps the plain exponential curve (already very tanky).
 */
const HERO_ELITE_TARGET_HP_MULT = 1.8;
const HERO_BOSS_TARGET_HP_MULT = 4.0;
const HERO_MINI_BOSS_TARGET_HP_MULT = 7.0;
// NOTE: the active values come from DifficultyDef (difficulty.ts); these
// constants remain the S57e sanity defaults used only if difficulty is unset.
function heroHpBonusPct(stack: number, targetMult: number): number {
    if (targetMult <= 0) return 0;
    const cur = 0.10 * Math.pow(1.18, stack - 1);
    if (cur >= targetMult) return 0;
    // modifier_rogue_creep's EXTRA_HEALTH_PERCENTAGE is additive with the wave
    // multiplier: final = cur + extra/100. (The old target/cur formula produced
    // cur * (target/cur) + 1 ≈ 3-4x the intended HP → wave-2 CM had 4600 HP.)
    return Math.round((targetMult - cur) * 100);
}

// Enemy archetype tuning (Brodota-inspired enemy skills, see wave_table.ts)
/** Dasher: short teleport-dash toward the hero on a cooldown. */
const DASHER_CD = 3.4;
const DASHER_MIN_DIST = 320;
const DASHER_MAX_DIST = 1250;
const DASHER_STEP = 330;
/** Turret: stationary caster that telegraphs and blasts the hero's position. */
const TURRET_CD = 3.6;
const TURRET_RANGE = 1350;
const TURRET_DELAY = 1.2;
const TURRET_RADIUS = 240;
const TURRET_PCT = 0.05;
/** Exploder: runs in, lights a fuse, blows up in an area after 0.9s. */
const EXPLODER_TRIGGER = 260;
const EXPLODER_FUSE = 0.9;
const EXPLODER_RADIUS = 300;
const EXPLODER_PCT = 0.07;
/** Flyer: faster than normal runners. */
const FLYER_SPEED_MULT = 1.3;

interface HeroEliteDef {
    hero: string;
    name: string;
    /** Fallback scripted skill used only when the native kit cannot be loaded/cast. */
    skill: string;
    minWave: number;
    /** Model scale (heroes are enlarged so they feel oppressive). */
    scale: number;
    /** Extra modifier_rogue_creep stacks over the wave (higher = tankier/harder). */
    power: number;
    /** Native Dota ability this elite casts every 5s. */
    kit: BossAbilityDef[];
}

/** Non-boss Dota heroes that appear as oversized elite enemies inside normal waves. */
const HERO_ELITES: HeroEliteDef[] = [
    { hero: "npc_dota_hero_sven", name: "斯温", skill: "nova", minWave: 2, scale: 1.8, power: 6, kit: [{ name: "sven_storm_bolt", label: "风暴之锤", kind: "target", level: 4, range: 650 }] },
    { hero: "npc_dota_hero_crystal_maiden", name: "水晶室女", skill: "nova", minWave: 2, scale: 1.6, power: 5, kit: [{ name: "crystal_maiden_frostbite", label: "冰封禁制", kind: "target", level: 4, range: 500 }] },
    { hero: "npc_dota_hero_lich", name: "巫妖", skill: "nova", minWave: 3, scale: 1.7, power: 5, kit: [{ name: "lich_frost_nova", label: "霜冻新星", kind: "target", level: 4, range: 600 }] },
    { hero: "npc_dota_hero_tiny", name: "小小", skill: "nova", minWave: 3, scale: 1.9, power: 7, kit: [{ name: "tiny_avalanche", label: "山崩", kind: "point", level: 4, range: 600 }] },
    { hero: "npc_dota_hero_dragon_knight", name: "龙骑士", skill: "nova", minWave: 4, scale: 1.8, power: 6, kit: [{ name: "dragon_knight_dragon_tail", label: "神龙摆尾", kind: "target", level: 4, range: 150 }] },
    { hero: "npc_dota_hero_spirit_breaker", name: "裂魂人", skill: "pull", minWave: 4, scale: 1.8, power: 6, kit: [{ name: "spirit_breaker_nether_strike", label: "幽冥一击", kind: "target", level: 1, range: 700 }] },
    { hero: "npc_dota_hero_chaos_knight", name: "混沌骑士", skill: "summon", minWave: 5, scale: 1.8, power: 6, kit: [{ name: "chaos_knight_chaos_bolt", label: "混乱之箭", kind: "target", level: 4, range: 500 }] },
    { hero: "npc_dota_hero_earthshaker", name: "撼地者", skill: "nova", minWave: 5, scale: 1.8, power: 6, kit: [{ name: "earthshaker_fissure", label: "沟壑", kind: "point", level: 4, range: 1200 }] },
    { hero: "npc_dota_hero_ogre_magi", name: "食人魔魔法师", skill: "summon", minWave: 6, scale: 1.8, power: 6, kit: [{ name: "ogre_magi_fireblast", label: "火焰爆轰", kind: "target", level: 4, range: 600 }] },
    { hero: "npc_dota_hero_centaur", name: "半人马战行者", skill: "pull", minWave: 6, scale: 1.9, power: 7, kit: [{ name: "centaur_hoof_stomp", label: "马蹄践踏", kind: "no_target", level: 4, range: 300 }] },
    { hero: "npc_dota_hero_skeleton_king", name: "冥魂大帝", skill: "summon", minWave: 7, scale: 1.8, power: 6, kit: [{ name: "skeleton_king_hellfire_blast", label: "冥火暴击", kind: "target", level: 4, range: 525 }] },
    { hero: "npc_dota_hero_tidehunter", name: "潮汐猎人", skill: "nova", minWave: 7, scale: 1.9, power: 7, kit: [{ name: "tidehunter_gush", label: "巨浪", kind: "target", level: 4, range: 550 }] },
    { hero: "npc_dota_hero_legion_commander", name: "军团指挥官", skill: "nova", minWave: 8, scale: 1.7, power: 6, kit: [{ name: "legion_commander_overwhelming_odds", label: "压倒性优势", kind: "no_target", level: 4, range: 550 }] },
    { hero: "npc_dota_hero_doom_bringer", name: "末日使者", skill: "nova", minWave: 8, scale: 1.9, power: 7, kit: [{ name: "doom_bringer_doom", label: "末日", kind: "target", level: 1, range: 550 }] },
    { hero: "npc_dota_hero_primal_beast", name: "原始野兽", skill: "pull", minWave: 9, scale: 2.0, power: 7, kit: [{ name: "primal_beast_uproar", label: "原始咆哮", kind: "no_target", level: 4, range: 600 }] },
    { hero: "npc_dota_hero_undying", name: "不朽尸王", skill: "summon", minWave: 9, scale: 1.8, power: 6, kit: [{ name: "undying_tombstone", label: "墓碑", kind: "point", level: 4, range: 1000 }] },
    { hero: "npc_dota_hero_monkey_king", name: "齐天大圣", skill: "summon", minWave: 10, scale: 1.7, power: 6, kit: [{ name: "monkey_king_boundless_strike", label: "棒击大地", kind: "point", level: 4, range: 900 }] },
    { hero: "npc_dota_hero_huskar", name: "哈斯卡", skill: "nova", minWave: 10, scale: 1.7, power: 6, kit: [{ name: "huskar_life_break", label: "牺牲", kind: "target", level: 1, range: 550 }] },
];

interface CreepTypeDef {
    unit: string;
    minWave: number;
    weight: number;
}

/** Extra neutral-creep species mixed into waves (each unlocks at minWave). */
const EXTRA_CREEPS: CreepTypeDef[] = [
    { unit: "npc_dota_neutral_kobold", minWave: 1, weight: 10 },
    { unit: "npc_dota_neutral_satyr_soulstealer", minWave: 3, weight: 10 },
    { unit: "npc_dota_neutral_centaur_outrunner", minWave: 4, weight: 10 },
    { unit: "npc_dota_neutral_wildkin", minWave: 5, weight: 8 },
    { unit: "npc_dota_neutral_mud_golem", minWave: 6, weight: 8 },
    { unit: "npc_dota_neutral_polar_furbolg_ursa_warrior", minWave: 6, weight: 8 },
    { unit: "npc_dota_neutral_ogre_mauler", minWave: 7, weight: 8 },
    { unit: "npc_dota_neutral_dark_troll", minWave: 8, weight: 8 },
    { unit: "npc_dota_neutral_harpy_storm", minWave: 8, weight: 8 },
    { unit: "npc_dota_neutral_satyr_hellcaller", minWave: 10, weight: 8 },
    { unit: "npc_dota_neutral_big_thunder_lizard", minWave: 12, weight: 8 },
    { unit: "npc_dota_neutral_granite_golem", minWave: 14, weight: 8 },
    { unit: "npc_dota_neutral_black_dragon", minWave: 16, weight: 8 },
];

interface BossRewardDef {
    id: string;
    name: string;
    desc: string;
    icon: string;
}

interface PendingPopup {
    victim: CDOTA_BaseNPC;
    amount: number;
    crit: boolean;
}

interface ShopStockEntry {
    item: ShopRollItem;
    sold: boolean;
    /** 非空 = 这张卡是「神话进阶」合成卡（消耗组件 + 金币，占 1 格）。 */
    recipe?: MythicRecipe;
}

/** 每波货架件数 / 手动刷新价格 / 每波手动刷新上限（S59: 收紧机会成本）。 */
const SHOP_STOCK_SIZE = 6;
const SHOP_REFRESH_COST = 120;
const SHOP_MAX_REFRESHES_PER_WAVE = 1;
/** 可用物品栏：6 格主背包（0..5）；槽 6..8 不再开放购买，让 6 格成为真实取舍。 */
const SHOP_INVENTORY_SLOTS = 6;
/** 通用主动技「闪避」：位移距离 / 冷却 / 减伤时间。 */
const DASH_DISTANCE = 380;
const DASH_COOLDOWN = 6;
const DASH_GUARD_TIME = 0.5;

/** Boss-kill loot: one of three (draft). */
const BOSS_REWARDS: BossRewardDef[] = [
    { id: "reward_relic_atk", name: "狂战之刃", desc: "永久：攻击力 +40。", icon: "s2r://panorama/images/items/broadsword_png.vtex" },
    { id: "reward_relic_as", name: "狂热手套", desc: "永久：攻击速度 +30。", icon: "s2r://panorama/images/spellicons/furbolg_enrage_attack_speed_png.vtex" },
    { id: "reward_relic_hp", name: "巨人之心", desc: "永久：最大生命 +300，并回满生命。", icon: "s2r://panorama/images/spellicons/magnus_strength_of_joelrak_png.vtex" },
    { id: "reward_relic_regen", name: "不朽之泉", desc: "永久：生命回复 +6/秒。", icon: "s2r://panorama/images/spellicons/health_regen_png.vtex" },
    { id: "reward_relic_armor", name: "黑龙鳞甲", desc: "永久：护甲 +5。", icon: "s2r://panorama/images/spellicons/shredder_reactive_armor_png.vtex" },
    { id: "reward_scroll", name: "秘典卷轴", desc: "随机一个已拥有强化 +1 级（没有可升的则 +300 金币）。", icon: "s2r://panorama/images/spellicons/sniper_assassinate_png.vtex" },
    { id: "reward_life", name: "不朽之盾", desc: "复活次数 +1（上限 5）。", icon: "s2r://panorama/images/spellicons/medusa_split_shot_png.vtex" },
    { id: "reward_gold", name: "赏金宝箱", desc: "获得 500 金币。", icon: "s2r://panorama/images/spellicons/sniper_shrapnel_png.vtex" },
];

const START_LIVES = 3;
const MAX_LIVES = 5;
/** Every 5s each hero boss / hero elite tries to cast one ability from its native kit. */
const BOSS_SKILL_INTERVAL = 5;

/** Boss 遗物 → 对应的永久 modifier 名（用于在「已选强化」里显示已拿到的遗物）。 */
const RELIC_MODIFIERS: Record<string, string> = {
    reward_relic_atk: "modifier_rogue_relic_attack",
    reward_relic_as: "modifier_rogue_relic_attackspeed",
    reward_relic_hp: "modifier_rogue_relic_health",
    reward_relic_regen: "modifier_rogue_relic_regen",
    reward_relic_armor: "modifier_rogue_relic_armor",
};

const RELIC_EFFECTS: Record<string, string> = {
    reward_relic_atk: "攻击 +40",
    reward_relic_as: "攻速 +30",
    reward_relic_hp: "生命 +300",
    reward_relic_regen: "回血 +6/s",
    reward_relic_armor: "护甲 +5",
};

@reloadable
export class GameMode {
    private hero?: CDOTA_BaseNPC_Hero;
    /** Persistent particle index for the PA Arcana shadow aura. */
    private paLookParticles: ParticleID[] = [];
    /** Official PA Arcana ambient particles (one per weapon bone). */
    private paOfficialParticles: { id: ParticleID; attach: string }[] = [];
    /** Dedicated ~30 Hz loop so blade flames stay glued to fast weapon swings (main onTick is only 4 Hz). */
    private paArcanaFlameLoopRunning = false;
    /** Official PA Arcana whole-body ambient (hand/leg ribbons + body embers), spawned on the hero. */
    private paAmbientParticle?: ParticleID;
    /** Official Arcana weapon model, bone-merged onto the hero (follows weapon0_0 / weapon_L). */
    private paWeaponProp?: CBaseEntity;
    private center = Vector(0, 0, 0);
    private enemies: EnemyInfo[] = [];
    private wave = 1;
    /** Enemies this wave will spawn (then the wave only ends when all are dead). */
    private waveQuota = 0;
    private waveSpawned = 0;
    /** Hero elites still to spawn in the current wave. */
    private heroElitesPending = 0;
    /** Current wave plan (data-driven batches from wave_table.ts). */
    private wavePlan?: WaveDef;
    /** Seconds since the current wave started (drives batch release). */
    private waveClock = 0;
    /** Index of the next batch to release. */
    private nextBatch = 0;
    /** Units already released from the current batch (MAX_ALIVE throttling). */
    private batchSpawned = 0;
    private runTime = 0;
    private kills = 0;
    private gameOver = false;
    private started = false;
    private offering = false;
    /** True until the opening unique-upgrade draft has been picked. */
    private openingPending = false;
    /** Number of upgrade drafts earned while another one was still unpicked.
     *  They queue up instead of overwriting (顶掉) the current offer. */
    private pendingOffers = 0;
    private offeredIds: string[] = [];
    /** Last offer payload; re-sent when the HUD says it is ready (handshake). */
    private offerOptions: RogueOfferOption[] = [];
    private upgradeLevels: Record<string, number> = {};
    private bossActive = false;
    private bossName = "";
    private bossSkillElapsed = 0;
    /** Arena hazard (telegraphed "落雷区"): countdown to next / blast delay / position. */
    private hazardElapsed = 0;
    private hazardDelay = 0;
    private hazardPos?: Vector;
    /** Attribute potions drunk per stat (drives the slowly rising price). */
    private potionBought: Record<string, number> = {};
    /** Last time the native-Assassinate AOE triggered (debounce). */
    private lastAssassinateAoe = -100;
    private lastPublishSecond = -1;
    private chaseElapsed = 0;
    private autoAttackElapsed = 0;
    private freezeElapsed = 0;
    /** Random hero skills owned this run, in skill-bar slot order (max 4). */
    private ownedSkills: OwnedSkill[] = [];
    /** Consecutive supply offers that contained no skill card (pity counter). */
    private skillDrought = 0;
    /** Cards currently offered in the supply draft (server-side pick validation). */
    private currentSupplyCards: SupplyOfferCard[] = [];
    /** Wave number that generated the current supply draft (stable across rerolls). */
    private supplyWave = 1;
    /** 本波随机货架（6 件） + 已售标记。 */
    private shopStock: ShopStockEntry[] = [];
    /** 本波已经手动刷新过几次。 */
    private shopRefreshesThisWave = 0;
    /** 静态可出货池（过滤掉非正面 / 无战斗价值物品）。 */
    private shopPool?: ShopRollItem[];
    /** 本局开局选择的流派（纯增益身份，影响强化/货架倾向）。 */
    private runStyle?: RunStyleDef;
    /** 本局难度档位（普通/困难/噩梦），只缩放敌人，不给玩家负面效果。 */
    private difficulty: DifficultyDef = defaultDifficulty();
    /** 本局选择的英雄（sniper / juggernaut / phantom_assassin）与本局契约。 */
    private heroId = "sniper";
    private runContract?: RunContractDef;
    /** runTime 到点后可再次闪避。 */
    private dashReadyAt = 0;
    /** Boss relic stacks (modifier name -> count); needed because native
     *  RespawnHero purges every Lua modifier, so we must re-apply them. */
    private relicStacks: Record<string, number> = {};
    /** "三条命": lives left before the run really ends. */
    private lives = START_LIVES;
    /** Waiting for the 2s revive timer after a death. */
    private respawnPending = false;
    /** Boss reward drafts queued while another offer was still open. */
    private pendingBossRewards = 0;
    /** What the currently shown offer is: difficulty / hero / opening / contract / upgrade / boss reward. */
    private draftKind: "none" | "difficulty" | "hero" | "opening" | "contract" | "upgrade" | "boss" = "none";
    /** Seedable RNG for drafts & omens; its seed is logged at run start. */
    private rng: Rng = new Rng(1);
    private runSeed = 0;
    /** How many rerolls were used this run (first `getFreeRerolls()` are free). */
    private rerollsUsed = 0;
    /** 本局环境词条 — rolled at every run start. */
    private runOmen?: RunOmenDef;
    /** Damage numbers queued in onEntityHurt; flushed once per tick. */
    private pendingPopups: PendingPopup[] = [];
    /** Signature of the last published build table payload. */
    private buildSig = "";

    public static Precache(this: void, context: CScriptPrecacheContext) {
        suppressClientsideWearables();
        PrecacheResource("particle", "particles/items_fx/chain_lightning.vpcf", context);
        // unique upgrade VFX
        PrecacheResource("particle", "particles/units/heroes/hero_sniper/sniper_shrapnel.vpcf", context);
        PrecacheResource("particle", "particles/units/heroes/hero_sniper/sniper_assassinate_impact_sparks.vpcf", context);
        PrecacheResource("particle", "particles/units/heroes/hero_sniper/sniper_assassinate_impact_blood.vpcf", context);
        PrecacheResource("particle", "particles/units/heroes/hero_sniper/sniper_base_attack_explosion.vpcf", context);
        PrecacheResource("particle", "particles/units/heroes/hero_medusa/medusa_bow_split_shot.vpcf", context);
        PrecacheResource("particle", "particles/units/heroes/hero_sniper/sniper_base_attack.vpcf", context);
        PrecacheResource("particle", "particles/units/heroes/hero_phantom_assassin/phantom_assassin_stifling_dagger.vpcf", context);
        PrecacheResource("particle", "particles/units/heroes/hero_phantom_assassin/phantom_assassin_phantom_strike.vpcf", context);
        PrecacheResource("particle", "particles/units/heroes/hero_phantom_assassin/phantom_assassin_coup_de_grace.vpcf", context);
        // PA Arcana custom look (body model + official weapon prop + particles).
        // The weapon model is spawned at runtime as a !bonemerge prop_dynamic.
        PrecacheModel(PA_ARCANA_MODEL, context);
        PrecacheModel(PA_ARCANA_WEAPON_MODEL, context);
        // Official Manifold Paradox blade flame systems (snapshot-driven).
        PrecacheResource("particle", PA_ARCANA_OFFICIAL_BLADE_L, context);
        PrecacheResource("particle", PA_ARCANA_OFFICIAL_BLADE_R, context);
        PrecacheResource("particle", PA_ARCANA_OFFICIAL_AMBIENT, context);
        // 被动暗杀只用 CP1 的 impact_sparks / impact_blood；原来的 line/glow/
        // startpoint/rings 需要 CP3/CP9（从没设置过）会塌成亮光点，已删。
        for (const h of HEROES) {
            PrecacheUnitByNameSync(h.heroName, context);
        }
        for (const boss of HERO_BOSSES) {
            PrecacheUnitByNameSync(boss.hero, context);
        }
        for (const elite of HERO_ELITES) {
            PrecacheUnitByNameSync(elite.hero, context);
        }
        for (const creep of EXTRA_CREEPS) {
            PrecacheUnitByNameSync(creep.unit, context);
        }
        // Every unit referenced by the data-driven wave table must be precached
        // (CreateUnitByName on an unprecached unit crashes/asserts).
        for (const unitName of WAVE_UNITS) {
            PrecacheUnitByNameSync(unitName, context);
        }
    }

    public static Activate(this: void) {
        // When the addon activates, create a new instance of this GameMode class.
        GameRules.Addon = new GameMode();
    }

    constructor() {
        this.configure();

        // Engine events (server side)
        ListenToGameEvent("game_rules_state_change", () => this.OnStateChange(), undefined);
        ListenToGameEvent("entity_killed", event => this.onEntityKilled(event), undefined);
        ListenToGameEvent("entity_hurt", event => this.onEntityHurt(event as unknown as EntityHurtEvent), undefined);

        // UI events
        CustomGameEventManager.RegisterListener("rogue_pick", (_playerId, data) => {
            this.OnPick(data.id);
        });
        CustomGameEventManager.RegisterListener("rogue_supply_confirm", (_playerId, data) => {
            this.onSupplyConfirm(data.id, data.replaceId);
        });
        CustomGameEventManager.RegisterListener("rogue_restart", () => {
            this.OnRestart();
        });
        CustomGameEventManager.RegisterListener("rogue_reroll", () => {
            this.OnReroll();
        });
        CustomGameEventManager.RegisterListener("rogue_client_ready", () => {
            this.onClientReady();
        });
        CustomGameEventManager.RegisterListener("rogue_extra_buy", (_playerId, data) => {
            this.onExtraBuy(data.id);
        });
        CustomGameEventManager.RegisterListener("rogue_extra_sell", (_playerId, data) => {
            this.onExtraSell(data.slot);
        });
        CustomGameEventManager.RegisterListener("rogue_shop_refresh", () => {
            this.onShopRefresh();
        });
        CustomGameEventManager.RegisterListener("rogue_dash", () => {
            this.onDash();
        });
    }

    /** 统一装备库目录 + 本波随机货架：HUD 面板用。 */
    private publishExtraShop(): void {
        const stock: RogueShopStockItem[] = [];
        for (const e of this.shopStock) {
            stock.push({
                id: e.item.id,
                cost: e.item.cost,
                cat: e.item.cat,
                icon: e.item.icon,
                tier: e.item.tier,
                tags: e.item.tags,
                sold: e.sold ? 1 : 0,
                recipe: e.recipe ? 1 : 0,
                needText: e.recipe ? e.recipe.needText : "",
            });
        }
        const owned = this.ownedShopItems();
        const table: RogueExtraShopTable = {
            count: stock.length,
            items: SHOP_ITEMS,
            stock,
            owned,
            refreshCost: this.getShopRefreshCost(),
            refreshesLeft: Math.max(0, SHOP_MAX_REFRESHES_PER_WAVE - this.shopRefreshesThisWave),
        };
        CustomNetTables.SetTableValue("rogue_hud", "extrashop", table);
    }

    /** Items in the 6 usable slots (0..5) for the sell strip. */
    private ownedShopItems(): RogueShopOwnedItem[] {
        const hero = this.hero;
        const out: RogueShopOwnedItem[] = [];
        if (!hero || hero.IsNull()) return out;
        const costs: Record<string, number> = {};
        for (const it of SHOP_ITEMS) costs[it.id] = it.cost;
        for (let slot = 0; slot < SHOP_INVENTORY_SLOTS; slot++) {
            const item = hero.GetItemInSlot(slot);
            if (!item || item.IsNull()) continue;
            const id = item.GetName();
            out.push({ slot, id, cost: costs[id] ?? 0 });
        }
        return out;
    }

    /** Equipment trading is only allowed while the post-wave supply draft is open. */
    private canUseSupplyShop(): boolean {
        return this.started && !this.gameOver && this.offering && this.draftKind === "upgrade";
    }

    /** Sell an owned item back at full price (no trap: cheap early buys can be swapped freely). */
    private onExtraSell(rawSlot: number): void {
        if (!this.started || this.gameOver) return;
        const hero = this.hero;
        if (!hero || hero.IsNull() || !hero.IsAlive()) return;
        if (!this.canUseSupplyShop()) {
            this.extraShopResult(0, "只能在清完一波后的补给弹窗中回收装备");
            return;
        }
        const slot = Math.floor(Number(rawSlot));
        if (!(slot >= 0 && slot < SHOP_INVENTORY_SLOTS)) return;
        const item = hero.GetItemInSlot(slot);
        if (!item || item.IsNull()) {
            this.extraShopResult(0, "该栏位没有可回收的装备");
            return;
        }
        const id = item.GetName();
        if (id.indexOf("item_rogue_potion_") === 0) {
            this.extraShopResult(0, "属性药水喝掉即生效，不能回收");
            return;
        }
        let cost = 0;
        let found = false;
        for (const it of SHOP_ITEMS) {
            if (it.id === id) { cost = it.cost; found = true; break; }
        }
        if (!found) {
            this.extraShopResult(0, "这件装备不在图鉴中，无法回收");
            return;
        }
        hero.RemoveItem(item);
        hero.SetGold(hero.GetGold() + cost, false);
        const raw = id.indexOf("item_") === 0 ? id.substring(5) : id;
        const mythic = findMythicRecipe(id);
        const label = mythic ? mythic.name : raw;
        this.publishExtraShop();
        this.publishState();
        this.extraShopResult(1, `已回收【${label}】，全额返还 ${cost} 金币`);
        print(`[roguelike] sold slot=${slot} ${id} +${cost}g`);
    }

    private getShopPool(): ShopRollItem[] {
        if (!this.shopPool) this.shopPool = buildShopPool();
        return this.shopPool;
    }

    /** 读取 0..5 主物品栏的 item id 列表。 */
    private ownedShopItemIds(): string[] {
        const hero = this.hero;
        const ids: string[] = [];
        if (!hero || hero.IsNull()) return ids;
        for (let slot = 0; slot < SHOP_INVENTORY_SLOTS; slot++) {
            const item = hero.GetItemInSlot(slot);
            if (item && !item.IsNull()) ids.push(item.GetName());
        }
        return ids;
    }

    /** 刚买了组件后，把新凑齐的配方立刻补成货架上的【可合成】卡（替换最贵的未售卡）。 */
    private refreshRecipeCardsInStock(): number {
        return injectRecipeCards(this.shopStock, this.ownedShopItemIds());
    }

    /** 为 `forWave` 重roll一整排随机货架（纯正面池 + 流派/强化标签轻加权）。 */
    private rollShopStockNow(forWave: number): void {
        const hero = this.hero;
        const gold = hero && !hero.IsNull() ? hero.GetGold() : 0;
        // Wave 1 starts at 0 gold: roll the shelf against a small assumed budget
        // so the opening shelf is never six unaffordable 700g cards.
        const budgetGold = forWave === 1 && gold < 150 ? 150 : gold;
        const styleTags = this.runStyle ? this.runStyle.shopTags : [];
        const favored = favoredShopTags(styleTags, this.upgradeLevels ?? {});
        const picked = rollShopStock(this.getShopPool(), forWave, SHOP_STOCK_SIZE, budgetGold, this.rng, favored);
        this.shopStock = [];
        for (const it of picked) {
            this.shopStock.push({ item: it, sold: false });
        }
        // Session 66: 凑齐组件的配方保底替换货架上最贵的一张普通卡，成为【可合成】卡。
        const recipeCards = injectRecipeCards(this.shopStock, this.ownedShopItemIds());
        const names: string[] = [];
        for (const e of this.shopStock) {
            const raw = e.item.id.indexOf("item_") === 0 ? e.item.id.substring(5) : e.item.id;
            names.push(e.recipe ? `recipe:${raw}` : raw);
        }
        print(`[roguelike] shop stock wave=${forWave} gold=${gold} items=${names.join(",")} recipes=${recipeCards}`);
        this.publishExtraShop();
    }

    /** 手动刷新货架：120 金 / 次（黄金契约减半），每波最多 1 次。 */
    private getShopRefreshCost(): number {
        return this.runContract && this.runContract.id === "contract_greed" ? Math.floor(SHOP_REFRESH_COST / 2) : SHOP_REFRESH_COST;
    }

    private onShopRefresh(): void {
        if (!this.started || this.gameOver) return;
        const hero = this.hero;
        if (!hero || hero.IsNull() || !hero.IsAlive()) return;
        if (!this.canUseSupplyShop()) {
            this.extraShopResult(0, "只能在清完一波后的补给弹窗中刷新货架");
            return;
        }
        if (this.shopRefreshesThisWave >= SHOP_MAX_REFRESHES_PER_WAVE) {
            this.extraShopResult(0, "本波刷新次数已用完（下一波清完会免费刷新）");
            return;
        }
        const cost = this.getShopRefreshCost();
        const gold = hero.GetGold();
        if (gold < cost) {
            this.extraShopResult(0, `金币不足：刷新需要 ${cost} 金币（当前 ${gold}）`);
            return;
        }
        hero.SetGold(gold - cost, false);
        this.shopRefreshesThisWave += 1;
        this.rollShopStockNow(this.wave);
        this.extraShopResult(1, `货架已刷新（-${cost} 金币）`);
        this.publishState();
    }

    /** HUD 装备库货架点击购买：必须在本波未售出的 6 件里，校验金币 / 背包。 */
    private onExtraBuy(id: string): void {
        if (!this.started || this.gameOver) return;
        const hero = this.hero;
        if (!hero || hero.IsNull() || !hero.IsAlive()) return;
        if (!this.canUseSupplyShop()) {
            this.extraShopResult(0, "只能在清完一波后的补给弹窗中购买装备");
            return;
        }
        let entry: ShopStockEntry | undefined = undefined;
        for (const e of this.shopStock) {
            if (e.item.id === id) { entry = e; break; }
        }
        if (!entry) {
            this.extraShopResult(0, "该装备不在本波货架中");
            return;
        }
        if (entry.sold) {
            this.extraShopResult(0, "这件装备本波已售出");
            return;
        }
        const def = entry.item;

        // 神话进阶合成卡：消耗组件 + 金币合成 1 件神装（占 1 格，背包满也能合）。
        if (entry.recipe) {
            this.craftMythicItem(entry, hero);
            return;
        }

        const gold = hero.GetGold();
        if (gold < def.cost) {
            this.extraShopResult(0, `金币不足：需要 ${def.cost} 金币（当前 ${gold}）`);
            return;
        }
        // 背包已满（6 格主物品栏）时不能购买：6 格让每件装备都是真实取舍
        let freeSlot = -1;
        for (let i = 0; i < SHOP_INVENTORY_SLOTS; i++) {
            if (!hero.GetItemInSlot(i)) { freeSlot = i; break; }
        }
        if (freeSlot < 0) {
            this.extraShopResult(0, "6 格装备栏已满：先回收一件再买");
            return;
        }
        const item = CreateItem(def.id, undefined, hero);
        if (!item || item.IsNull()) {
            this.extraShopResult(0, "该装备当前无法购买");
            return;
        }
        hero.AddItem(item);
        // 保险：确认装备真的进了 6 格主物品栏（槽 0..5）。引擎若把它塞进隐藏的
        // 「中立物品槽」（槽 17）或背包，用户会“花了钱但物品栏看不见”→ 回滚退款。
        if (!item.IsNull()) {
            const landed = item.GetItemSlot() as unknown as number;
            if (landed >= SHOP_INVENTORY_SLOTS) {
                hero.RemoveItem(item);
                hero.SetGold(gold, false);
                print(`[roguelike] extra shop reject ${def.id}: landed in slot ${landed}, refunded`);
                this.extraShopResult(0, "这件装备无法放进 6 格物品栏，已退款");
                this.publishState();
                return;
            }
        }
        hero.SetGold(gold - def.cost, false);
        entry.sold = true;
        // 若这件装备刚好凑齐了某个神话配方，立刻把对应的【可合成】卡补进货架。
        const injectedAfterBuy = this.refreshRecipeCardsInStock();
        print(`[roguelike] shop buy ${def.id} cost=${def.cost} gold ${gold}->${hero.GetGold()} recipeCards+=${injectedAfterBuy}`);
        this.extraShopResult(1, `购买成功 · 花费 ${def.cost} 金币，剩余 ${hero.GetGold()}`);
        this.publishExtraShop();
        this.publishState();
    }

    /** 从 0..5 主物品栏里找出配方需要的组件（按件数计；缺件返回 undefined）。 */
    private collectRecipeItems(hero: CDOTA_BaseNPC_Hero, recipe: MythicRecipe): CDOTA_Item[] | undefined {
        const need: Record<string, number> = {};
        for (const id of recipe.ingredientIds) need[id] = (need[id] ?? 0) + 1;
        const picked: CDOTA_Item[] = [];
        for (let slot = 0; slot < SHOP_INVENTORY_SLOTS; slot++) {
            const item = hero.GetItemInSlot(slot);
            if (!item || item.IsNull()) continue;
            const itemId = item.GetName();
            const left = need[itemId] ?? 0;
            if (left <= 0) continue;
            need[itemId] = left - 1;
            picked.push(item);
        }
        for (const id of recipe.ingredientIds) {
            if ((need[id] ?? 0) > 0) return undefined;
        }
        return picked;
    }

    /** 合成失败时把刚消耗的组件原样发回背包（纯回滚用，正常流程不会走到）。 */
    private restoreRecipeIngredients(hero: CDOTA_BaseNPC_Hero, recipe: MythicRecipe): void {
        for (const id of recipe.ingredientIds) {
            const item = CreateItem(id, undefined, hero);
            if (item && !item.IsNull()) hero.AddItem(item);
        }
    }

    /**
     * 神话进阶合成：校验金币/组件 → 删除组件 → 放入神装（占 1 格）→ 扣金币。
     * 背包满也能合：2→1 或 3→1 天然腾出格子；若引擎把结果塞到 6 格以外则回滚组件。
     */
    private craftMythicItem(entry: ShopStockEntry, hero: CDOTA_BaseNPC_Hero): void {
        const recipe = entry.recipe;
        if (!recipe) return;
        const gold = hero.GetGold();
        if (gold < recipe.cost) {
            this.extraShopResult(0, `金币不足：合成【${recipe.name}】需要 ${recipe.cost} 金币（当前 ${gold}）`);
            return;
        }
        const items = this.collectRecipeItems(hero, recipe);
        if (!items) {
            this.extraShopResult(0, `组件不齐：需要 ${recipe.needText}`);
            return;
        }
        for (const it of items) hero.RemoveItem(it);

        const result = CreateItem(recipe.resultId, undefined, hero);
        if (!result || result.IsNull()) {
            this.restoreRecipeIngredients(hero, recipe);
            this.publishExtraShop();
            this.publishState();
            this.extraShopResult(0, "该神装当前无法合成，组件已退回");
            return;
        }
        hero.AddItem(result);
        const landed = result.GetItemSlot() as unknown as number;
        if (landed < 0 || landed >= SHOP_INVENTORY_SLOTS) {
            hero.RemoveItem(result);
            this.restoreRecipeIngredients(hero, recipe);
            this.publishExtraShop();
            this.publishState();
            print(`[roguelike] craft reject ${recipe.resultId}: landed in slot ${landed}, restored components`);
            this.extraShopResult(0, "该神装无法放进 6 格物品栏，组件已退回");
            return;
        }
        hero.SetGold(gold - recipe.cost, false);
        hero.CalculateStatBonus(true);
        entry.sold = true;
        print(`[roguelike] craft ${recipe.resultId} cost=${recipe.cost} gold ${gold}->${hero.GetGold()}`);
        this.extraShopResult(1, `合成成功：【${recipe.name}】 · 花费 ${recipe.cost} 金币，剩余 ${hero.GetGold()}`);
        this.publishExtraShop();
        this.publishState();
    }

    /** 扩展装备购买结果：显示在装备库面板内（面板打开时 HUD 横幅会被盖住）。 */
    private extraShopResult(ok: number, text: string): void {
        const player = PlayerResource.GetPlayer(PLAYER_ID);
        if (player) CustomGameEventManager.Send_ServerToPlayer(player, "rogue_extra_result", { ok, text });
    }

    private configure(): void {
        const mode = GameRules.GetGameModeEntity();

        // Force the roguelike hero: no hero-selection screen, no bots.
        mode.SetCustomGameForceHero(HERO_NAME);
        mode.SetFixedRespawnTime(99999);

        // No fog of war: the whole arena is visible (unseen + shroud fog both off).
        mode.SetUnseenFogOfWarEnabled(false);
        mode.SetFogOfWarDisabled(true);

        // Native hero XP/levels are used (kills grant Dota XP, the hero levels up
        // and every level-up gives a roguelike upgrade pick).
        // The native Dota shop is removed: all purchases go through the HUD 装备库.

        GameRules.SetCustomGameTeamMaxPlayers(DotaTeam.GOODGUYS, 1);
        GameRules.SetCustomGameTeamMaxPlayers(DotaTeam.BADGUYS, 1);
        GameRules.SetHeroSelectionTime(0);
        GameRules.SetShowcaseTime(0);
        GameRules.SetPreGameTime(0);
        GameRules.SetPostGameTime(0);
        GameRules.SetStartingGold(0);
        GameRules.SetGoldPerTick(0);
        GameRules.SetHideKillMessageHeaders(true);
        GameRules.SetCustomGameSetupAutoLaunchDelay(0.2);
    }

    public OnStateChange(): void {
        const state = GameRules.State_Get();

        if (state === GameState.CUSTOM_GAME_SETUP) {
            Timers.CreateTimer(0.5, () => {
                GameRules.FinishCustomGameSetup();
            });
        }

        if (state === GameState.PRE_GAME) {
            Timers.CreateTimer(0.2, () => this.StartGame());
        }
    }

    private StartGame(): void {
        if (this.started) return;

        suppressClientsideWearables();
        const player = PlayerResource.GetPlayer(PLAYER_ID);
        if (!player) {
            Timers.CreateTimer(0.5, () => this.StartGame());
            return;
        }

        const hero = player.GetAssignedHero();
        if (!hero) {
            Timers.CreateTimer(0.5, () => this.StartGame());
            return;
        }

        this.started = true;
        this.hero = hero;

        // Bring the hero to the middle of the flat template map and focus the camera.
        FindClearSpaceForUnit(hero, Vector(0, 0, 0), true);
        this.center = hero.GetAbsOrigin();

        if (hero.FindAbilityByName("ability_rogue_bolt") === undefined) hero.AddAbility("ability_rogue_bolt");
        hero.SetGold(0, false);
        this.heroId = defaultHero().id;
        this.ownedSkills = [];
        this.skillDrought = 0;
        this.currentSupplyCards = [];
        const baseMod = findHero(this.heroId)?.baseModifier ?? "modifier_rogue_base";
        if (hero.FindModifierByName(baseMod) === undefined) {
            hero.AddNewModifier(hero, undefined, baseMod, {});
        }
        this.resetHeroAbilities(hero);
        hero.CalculateStatBonus(true);

        this.removeNativeShop();
        this.runSeed = Math.floor((GetSystemTimeMS() + Math.random() * 1000000) % 2000000000) + 1;
        this.rng = new Rng(this.runSeed);
        this.rerollsUsed = 0;
        this.rollRunOmen();
        this.prepareWavePlan();
        this.heroElitesPending = 0;
        this.runStyle = undefined;
        this.runContract = undefined;
        this.relicStacks = {};
        this.dashReadyAt = 0;
        this.difficulty = defaultDifficulty();
        this.shopRefreshesThisWave = 0;
        this.shopStock = [];
        this.rollShopStockNow(1);

        print(`[roguelike] run started seed=${this.runSeed}`);
        this.publishState();
        this.publishExtraShop();
        // Freeze the first wave until difficulty + opening style are picked
        // (the offer itself is sent 0.5s later so the HUD has time to subscribe).
        this.openingPending = true;
        Timers.CreateTimer(0.5, () => {
            this.offerDifficultyDraft();
        });

        // Main loop (the callback returning TICK reschedules the timer).
        Timers.CreateTimer(TICK, () => {
            this.onTick();
            return TICK;
        });
    }

    // ------------------------------------------------------------------
    // Main loop
    // ------------------------------------------------------------------

    /**
     * Kills enemy momentum while a draft panel is open: stop every chaser,
     * clear its force-attack pin (otherwise neutral creeps keep walking),
     * and skip all timers in onTick. Re-issued chase orders resume on pick.
     */
    private freezeGameplayForOffer(): void {
        this.freezeElapsed = (this.freezeElapsed ?? 0) + TICK;
        if (this.freezeElapsed < 0.2) return;
        this.freezeElapsed = 0;
        for (const info of this.enemies) {
            const unit = info.unit;
            if (!unit || unit.IsNull() || !unit.IsAlive()) continue;
            unit.SetForceAttackTarget(undefined);
            if (!unit.IsChanneling()) {
                ExecuteOrderFromTable({
                    UnitIndex: unit.entindex(),
                    OrderType: UnitOrder.STOP,
                });
            }
        }
    }

    private onTick(): void {
        if (!this.started || this.gameOver) return;

        const hero = this.hero;
        if (!hero || hero.IsNull()) return;
        if (hero.IsAlive()) this.updatePaArcanaFlames(hero);
        if (!hero.IsAlive()) {
            if (!this.respawnPending) this.onHeroDeath();
            return;
        }

        // Random-skill run: no native ability points; skills only cost cooldowns,
        // so keep the hero's (expanded) mana pool topped up.
        if (hero.GetAbilityPoints() > 0) hero.SetAbilityPoints(0);
        if (hero.GetMana() < hero.GetMaxMana()) hero.SetMana(hero.GetMaxMana());

        // The rock ring has no nav collision, so keep the hero in front of it.
        this.clampHeroToArena(hero);

        // Supply draft (upgrade + shop) is a real tactical pause: timers, spawns,
        // hazard and enemy orders all freeze until the player presses 出发.
        if (this.offering || this.openingPending) {
            this.freezeGameplayForOffer();
            return;
        }
        this.freezeElapsed = 0;

        this.runTime += TICK;
        this.waveClock += TICK;
        this.tickWaveSpawns();

        // Wave ends ONLY when every batch of the plan has been released,
        // all pending hero elites are out, and every enemy is dead.
        if (this.wavePlan !== undefined
            && this.nextBatch >= this.wavePlan.batches.length
            && (this.heroElitesPending ?? 0) <= 0
            && (this.waveSpawned ?? 0) >= (this.waveQuota ?? 0)
            && this.enemies.length === 0) {
            this.onWaveCleared();
            this.wave += 1;
            this.onWaveStart();
        }

        // Auto-attack: after the spawn teleport the engine does not reliably
        // auto-acquire targets, so drive the hero's basic attack ourselves.
        this.autoAttackElapsed = (this.autoAttackElapsed ?? 0) + TICK;
        if (this.autoAttackElapsed >= 0.3) {
            this.autoAttackElapsed = 0;
            // Never interrupt a manual active skill cast/channel (e.g. Assassinate).
            if (!hero.IsChanneling() && hero.GetCurrentActiveAbility() === undefined
                && !hero.IsAttacking() && !hero.IsMoving()) {
                // Only attack inside the hero's real range: the old +150 made
                // the hero pick off creeps long before they could ever hit him.
                const range = hero.Script_GetAttackRange();
                const hp = hero.GetAbsOrigin();
                let best: EnemyInfo | undefined = undefined;
                let bestD = range * range;
                for (const info of this.enemies) {
                    const unit = info.unit;
                    if (!unit || unit.IsNull() || !unit.IsAlive()) continue;
                    const up = unit.GetAbsOrigin();
                    const dx = up.x - hp.x;
                    const dy = up.y - hp.y;
                    const d2 = dx * dx + dy * dy;
                    if (d2 <= bestD) {
                        bestD = d2;
                        best = info;
                    }
                }
                if (best !== undefined) {
                    ExecuteOrderFromTable({
                        UnitIndex: hero.entindex(),
                        OrderType: UnitOrder.ATTACK_TARGET,
                        TargetIndex: best.unit.entindex(),
                    });
                }
            }
        }

        // Push EVERY enemy toward the hero twice a second. Earlier we only
        // re-ordered enemies farther than 650 → ones that reached that ring
        // dropped their move order and idled ("巡逻/逛街"). Now: out of their
        // own attack range → keep moving at the hero; inside it → attack order.
        this.chaseElapsed = (this.chaseElapsed ?? 0) + TICK;
        if (this.chaseElapsed >= 0.5) {
            this.chaseElapsed = 0;
            this.sweepVisualGarbage();
            const heroPos = hero.GetAbsOrigin();
            for (const info of this.enemies) {
                const unit = info.unit;
                if (!unit || unit.IsNull() || !unit.IsAlive()) continue;
                // Turrets hold their position; a fused exploder stands still until it blows.
                if (info.arch === "turret") continue;
                if (info.fuse !== undefined) continue;
                // A hero boss / elite mid-cast (or channeling) must not be interrupted
                // by chase orders — that would cancel the ability cast.
                if (info.castUntil !== undefined && this.runTime < info.castUntil) continue;
                if (unit.IsChanneling()) continue;
                const up = unit.GetAbsOrigin();
                const dx = up.x - heroPos.x;
                const dy = up.y - heroPos.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist > unit.Script_GetAttackRange() + 30) {
                    // Neutral creeps (gnoll assassin, …) run their own camp /
                    // wander AI, which keeps overriding plain MOVE orders → they
                    // hover around "patrolling" instead of coming in. Pinning
                    // them with SetForceAttackTarget makes them actually walk
                    // at the hero (verified: gnoll 1200 → 720 while chasing).
                    unit.SetForceAttackTarget(hero);
                } else if (!unit.IsAttacking()) {
                    ExecuteOrderFromTable({
                        UnitIndex: unit.entindex(),
                        OrderType: UnitOrder.ATTACK_TARGET,
                        TargetIndex: hero.entindex(),
                    });
                }
            }
        }

        // Brodota-inspired enemy archetypes: dasher dash, turret telegraphed
        // blast, exploder fuse. (Flyers only get a speed boost at spawn.)
        this.tickEnemyArchetypes(hero);

        // Bosses AND oversized hero elites both cast their signature skill every 8s.
        const hasSkillCaster = this.bossActive || this.enemies.some(e => e.heroElite === true && !!e.bossSkill);
        if (hasSkillCaster) {
            this.bossSkillElapsed = (this.bossSkillElapsed ?? 0) + TICK;
            if (this.bossSkillElapsed >= BOSS_SKILL_INTERVAL) {
                this.bossSkillElapsed = 0;
                this.castBossSkill();
            }
        }

        this.tickHazard();
        this.tickPotions();
        this.flushPopups();

        const sec = Math.floor(this.runTime);
        if (sec !== this.lastPublishSecond) {
            this.lastPublishSecond = sec;
            this.publishState();
        }
    }

    /** Roll this run's environment omen and attach its stat modifier. */
    private rollRunOmen(): void {
        const hero = this.hero;
        if (!hero) return;
        const omen = rollOmen(this.rng);
        this.runOmen = omen;
        hero.AddNewModifier(hero, undefined, "modifier_rogue_omen", omen as unknown as object);
        hero.CalculateStatBonus(true);
        print(`[roguelike] omen ${omen.id} (${omen.name})`);
    }

    // ------------------------------------------------------------------
    // Waves and enemies
    // ------------------------------------------------------------------

    /**
     * Build this wave's batch plan from wave_table.ts and reset the spawn cursor.
     * Called at run start and on every wave start.
     */
    private prepareWavePlan(): void {
        const base = waveDefFor(this.wave);
        this.wavePlan = base;
        this.waveQuota = totalCount(base);
        this.waveSpawned = 0;
        this.waveClock = 0;
        this.nextBatch = 0;
        this.batchSpawned = 0;
    }

    /**
     * Release wave-table batches whose time has come. A batch is released up to
     * MAX_ALIVE; whatever does not fit stays queued for the next tick.
     */
    private tickWaveSpawns(): void {
        const plan = this.wavePlan;
        if (!plan) return;
        // Hero elites come out first, as soon as there is room on the field.
        if ((this.heroElitesPending ?? 0) > 0 && this.enemies.length < MAX_ALIVE) {
            const pending = this.heroElitesPending;
            this.spawnHeroElite();
            this.heroElitesPending = pending - 1;
        }
        let guard = 0;
        while (this.nextBatch < plan.batches.length && guard < 8) {
            guard += 1;
            const batch = plan.batches[this.nextBatch];
            if (batch.at > this.waveClock) break;
            if (this.enemies.length >= MAX_ALIVE) break;
            while (this.batchSpawned < batch.count && this.enemies.length < MAX_ALIVE) {
                this.spawnEnemy(batch.unit, false, {
                    hpPct: batch.hpPct,
                    dmgPct: batch.dmgPct,
                    gold: batch.gold,
                    arch: batch.arch,
                    stackDelta: batch.stackDelta,
                });
                this.batchSpawned += 1;
                this.waveSpawned += 1;
            }
            if (this.batchSpawned < batch.count) break;
            this.nextBatch += 1;
            this.batchSpawned = 0;
        }
    }

    /** Explosion particle at a world position (turret blast / exploder). */
    private spawnExplosionFx(pos: Vector, life: number): void {
        const fx = ParticleManager.CreateParticle(
            "particles/units/heroes/hero_sniper/sniper_base_attack_explosion.vpcf",
            ParticleAttachment.WORLDORIGIN,
            undefined,
        );
        ParticleManager.SetParticleControl(fx, 0, pos);
        Timers.CreateTimer(life, () => {
            ParticleManager.DestroyParticle(fx, false);
            ParticleManager.ReleaseParticleIndex(fx);
        });
    }

    /** Telegraphed sky bolts over a spot (same particle as the arena hazard). */
    private lightningWarn(spot: Vector, bolts: number, step: number): void {
        for (let i = 0; i < bolts; i++) {
            Timers.CreateTimer(i * step, () => {
                const warn = ParticleManager.CreateParticle(
                    "particles/items_fx/chain_lightning.vpcf",
                    ParticleAttachment.WORLDORIGIN,
                    undefined,
                );
                ParticleManager.SetParticleControl(warn, 0, Vector(spot.x, spot.y, spot.z + 900));
                ParticleManager.SetParticleControl(warn, 1, spot);
                Timers.CreateTimer(0.4, () => {
                    ParticleManager.DestroyParticle(warn, false);
                    ParticleManager.ReleaseParticleIndex(warn);
                });
            });
        }
    }

    /**
     * Per-tick enemy archetype behaviour:
     *  - dasher (gnoll / centaur): teleport-dash toward the hero every few seconds
     *  - turret (stationary ranged creep): telegraphs the hero's position and blasts it
     *  - exploder (kobold): runs in, lights a fuse at 260 range, blows up after 0.9s
     *  - flyer (harpy): only a spawn-time speed boost (see spawnEnemy)
     * The exploder kills itself without an attacker so the hero gets no credit.
     */
    private tickEnemyArchetypes(hero: CDOTA_BaseNPC_Hero): void {
        const heroPos = hero.GetAbsOrigin();
        const list = this.enemies.slice();
        for (const info of list) {
            const unit = info.unit;
            if (!unit || unit.IsNull() || !unit.IsAlive()) continue;
            const arch = info.arch;
            if (!arch || arch === "normal" || arch === "flyer") continue;
            const up = unit.GetAbsOrigin();
            const dx = heroPos.x - up.x;
            const dy = heroPos.y - up.y;
            const dist = Math.sqrt(dx * dx + dy * dy);

            if (arch === "dasher") {
                info.skillCd = (info.skillCd ?? 0) - TICK;
                if (info.skillCd <= 0 && dist > DASHER_MIN_DIST && dist < DASHER_MAX_DIST) {
                    info.skillCd = DASHER_CD;
                    const step = Math.min(DASHER_STEP, dist - 160);
                    if (step > 40) {
                        const nx = up.x + (dx / dist) * step;
                        const ny = up.y + (dy / dist) * step;
                        FindClearSpaceForUnit(unit, Vector(nx, ny, up.z), true);
                    }
                }
            } else if (arch === "turret") {
                info.skillCd = (info.skillCd ?? 0) - TICK;
                if (info.turretDelay === undefined && info.skillCd <= 0 && dist < TURRET_RANGE) {
                    info.skillCd = TURRET_CD;
                    info.turretX = heroPos.x;
                    info.turretY = heroPos.y;
                    info.turretDelay = TURRET_DELAY;
                    this.lightningWarn(Vector(heroPos.x, heroPos.y, heroPos.z), 2, 0.35);
                }
                if (info.turretDelay !== undefined) {
                    info.turretDelay -= TICK;
                    if (info.turretDelay <= 0) {
                        const tx = info.turretX !== undefined ? info.turretX : heroPos.x;
                        const ty = info.turretY !== undefined ? info.turretY : heroPos.y;
                        info.turretDelay = undefined;
                        info.turretX = undefined;
                        info.turretY = undefined;
                        this.spawnExplosionFx(Vector(tx, ty, heroPos.z), 0.8);
                        const bx = heroPos.x - tx;
                        const by = heroPos.y - ty;
                        if (bx * bx + by * by <= TURRET_RADIUS * TURRET_RADIUS) {
                            ApplyDamage({
                                victim: hero,
                                attacker: unit,
                                damage: hero.GetMaxHealth() * TURRET_PCT + 10 + this.wave * 2,
                                damage_type: DamageTypes.MAGICAL,
                            });
                        }
                        print("[roguelike] turret blast");
                    }
                }
            } else if (arch === "exploder") {
                if (info.fuse === undefined) {
                    if (dist < EXPLODER_TRIGGER) {
                        info.fuse = EXPLODER_FUSE;
                        ExecuteOrderFromTable({
                            UnitIndex: unit.entindex(),
                            OrderType: UnitOrder.STOP,
                        });
                    }
                } else {
                    info.fuse -= TICK;
                    if (info.fuse <= 0) {
                        info.fuse = undefined;
                        this.spawnExplosionFx(Vector(up.x, up.y, up.z), 0.8);
                        if (dist <= EXPLODER_RADIUS) {
                            ApplyDamage({
                                victim: hero,
                                attacker: unit,
                                damage: hero.GetMaxHealth() * EXPLODER_PCT + 10 + this.wave * 3,
                                damage_type: DamageTypes.MAGICAL,
                            });
                        }
                        print("[roguelike] exploder blast");
                        // No attacker → self-destruct gives the hero no kill credit/reward.
                        unit.Kill(undefined, undefined);
                    }
                }
            }
        }
    }

    /**
     * 地图机制：每隔 14 秒在英雄附近随机标出一个「落雷区」(先 1.6s 预警)，
     * 爆炸时对范围内英雄造成 8% 最大生命魔法伤害，对敌人造成 15% 最大生命魔法伤害。
     * 玩家可以走位躲开；把怪引到圈里也能炸怪。
     */
    private tickHazard(): void {
        const hero = this.hero;
        if (!hero || hero.IsAlive() === false) return;
        if (this.hazardDelay > 0) {
            this.hazardDelay -= TICK;
            if (this.hazardDelay <= 0 && this.hazardPos !== undefined) {
                const pos = this.hazardPos;
                this.hazardPos = undefined;
                const fx = ParticleManager.CreateParticle(
                    "particles/units/heroes/hero_sniper/sniper_base_attack_explosion.vpcf",
                    ParticleAttachment.WORLDORIGIN,
                    undefined,
                );
                ParticleManager.SetParticleControl(fx, 0, pos);
                Timers.CreateTimer(1.0, () => {
                    ParticleManager.DestroyParticle(fx, false);
                    ParticleManager.ReleaseParticleIndex(fx);
                });
                const hp = hero.GetAbsOrigin();
                const dx = hp.x - pos.x;
                const dy = hp.y - pos.y;
                if (dx * dx + dy * dy <= 420 * 420) {
                    ApplyDamage({
                        victim: hero,
                        attacker: hero,
                        damage: hero.GetMaxHealth() * 0.08,
                        damage_type: DamageTypes.MAGICAL,
                    });
                }
                const enemies = FindUnitsInRadius(
                    hero.GetTeamNumber(),
                    pos,
                    undefined,
                    420,
                    UnitTargetTeam.ENEMY,
                    UnitTargetType.BASIC | UnitTargetType.HERO,
                    UnitTargetFlags.NONE,
                    FindOrder.ANY,
                    false,
                );
                for (const enemy of enemies) {
                    if (enemy && !enemy.IsNull() && enemy.IsAlive()) {
                        ApplyDamage({
                            victim: enemy,
                            attacker: hero,
                            damage: enemy.GetMaxHealth() * 0.15,
                            damage_type: DamageTypes.MAGICAL,
                        });
                    }
                }
                print("[roguelike] hazard blast");
            }
            return;
        }
        this.hazardElapsed = (this.hazardElapsed ?? 0) + TICK;
        if (this.hazardElapsed < 14) return;
        this.hazardElapsed = 0;
        const hp = hero.GetAbsOrigin();
        const ang = Math.random() * Math.PI * 2;
        const r = 220 + Math.random() * 420;
        this.hazardPos = Vector(hp.x + Math.cos(ang) * r, hp.y + Math.sin(ang) * r, hp.z);
        this.hazardDelay = 1.6;
        // NOTE: 之前用了 sniper_shrapnel.vpcf 当预警 → 玩家以为是“没学散弹也触发了被动散弹”。
        // 现在改用从天而降的闪电束预警（每 0.2s 一道，1.6s 共 8 道）。
        const spot = this.hazardPos;
        for (let i = 0; i < 8; i++) {
            Timers.CreateTimer(i * 0.2, () => {
                const warn = ParticleManager.CreateParticle(
                    "particles/items_fx/chain_lightning.vpcf",
                    ParticleAttachment.WORLDORIGIN,
                    undefined,
                );
                ParticleManager.SetParticleControl(warn, 0, Vector(spot.x, spot.y, spot.z + 900));
                ParticleManager.SetParticleControl(warn, 1, spot);
                Timers.CreateTimer(0.4, () => {
                    ParticleManager.DestroyParticle(warn, false);
                    ParticleManager.ReleaseParticleIndex(warn);
                });
            });
        }
        print("[roguelike] hazard telegraph");
    }

    /**
     * 属性药水：商店买到的 item_rogue_potion_str/agi/int 放在背包里时自动“喝掉”：
     * 永久 +2 对应属性；同一属性的药水每买一次，下一次实际多花 25 金币
     * （商店标价固定 200 是底价，多出的部分在这里从金币里扣）。
     */
    private tickPotions(): void {
        const hero = this.hero;
        if (!hero || !hero.IsAlive()) return;
        for (let slot = 0; slot < 9; slot++) {
            const item = hero.GetItemInSlot(slot);
            if (!item || item.IsNull()) continue;
            const name = item.GetName();
            if (name.indexOf("item_rogue_potion_") !== 0) continue;
            const stat = name.substring("item_rogue_potion_".length);
            hero.RemoveItem(item);
            this.applyPotion(stat);
            const bought = this.potionBought[stat] ?? 0;
            this.potionBought[stat] = bought + 1;
            if (bought > 0) hero.SetGold(Math.max(0, hero.GetGold() - bought * 25), false);
            print(`[roguelike] drank ${name} -> ${stat} +2 (#${bought + 1})`);
        }
    }

    /** 属性药水：给英雄叠一层永久 +2 属性（str/agi/int）。 */
    private applyPotion(stat: string): void {
        const hero = this.hero;
        if (!hero) return;
        const modName = "modifier_rogue_attr_" + stat;
        const existing = hero.FindModifierByName(modName);
        if (existing) existing.SetStackCount(existing.GetStackCount() + 1);
        else {
            const m = hero.AddNewModifier(hero, undefined, modName, {});
            if (m !== undefined) m.SetStackCount(1);
        }
        hero.CalculateStatBonus(true);
    }

    private onWaveStart(): void {
        print(`[roguelike] wave ${this.wave}`);
        this.prepareWavePlan();
        const tier: BossTier = this.wavePlan ? this.wavePlan.boss : bossTierFor(this.wave);
        const isBossWave = tier !== "none";
        // Hero elites: from wave 2 on, every wave brings oversized Dota heroes.
        // Boss waves only add one elite from wave 10 on (the boss already is a hero).
        this.heroElitesPending = this.wave >= 2
            ? Math.min(this.difficulty.eliteCap, isBossWave ? (this.wave >= 10 ? 1 : 0) : 1 + Math.floor((this.wave - 2) / 5))
            : 0;
        if (isBossWave) {
            this.spawnBoss(tier);
        }
        if (this.heroElitesPending > 0) {
            print(`[roguelike] wave ${this.wave} hero elites: ${this.heroElitesPending}`);
        }
        print(`[roguelike] wave ${this.wave} plan batches=${this.wavePlan ? this.wavePlan.batches.length : 0} units=${this.waveQuota} boss=${tier}`);
        this.publishState();
    }

    private spawnBoss(tier: BossTier): void {
        const hero = this.hero;
        if (!hero) return;
        const idx = Math.max(0, Math.floor(this.wave / BOSS_EVERY) - 1);
        const def = HERO_BOSSES[idx % HERO_BOSSES.length];
        const scale = tier === "final" ? BOSS_SCALE_FINAL : tier === "mini" ? BOSS_SCALE_MINI : BOSS_SCALE;
        const extraStacks = tier === "final" ? BOSS_EXTRA_STACKS_FINAL : tier === "mini" ? BOSS_EXTRA_STACKS_MINI : BOSS_EXTRA_STACKS;
        const label = def.name + (tier === "final" ? "【总Boss】" : tier === "mini" ? "【小Boss】" : "");
        const pos = this.spawnPoint(900, 1100);
        const unit = CreateUnitByName(def.hero, pos, true, undefined, undefined, DotaTeam.BADGUYS);
        if (!unit || unit.IsNull()) {
            print(`[roguelike] failed to spawn hero boss ${def.hero}`);
            return;
        }
        unit.SetTeam(DotaTeam.BADGUYS);
        unit.SetModelScale(scale);
        const bossStack = this.wave + extraStacks;
        const bossTargetHp = tier === "final" ? 0 : tier === "mini" ? this.difficulty.miniBossHpMult : this.difficulty.bossHpMult;
        this.scaleCreep(unit, bossStack, heroHpBonusPct(bossStack, bossTargetHp));
        ExecuteOrderFromTable({
            UnitIndex: unit.entindex(),
            OrderType: UnitOrder.MOVE_TO_POSITION,
            Position: hero.GetAbsOrigin(),
        });
        this.enemies.push({ unit, boss: true, bossName: label, bossSkill: def.skill, bossTier: tier, kit: def.kit, skillIdx: 0 });
        this.bossActive = true;
        this.bossName = label;
        this.bossSkillElapsed = 0;
        this.publishState();
        print(`[roguelike] hero boss spawn ${def.hero} (${label}, tier=${tier}, scale=${scale}, stacks=${this.wave + extraStacks})`);
    }

    /**
     * Hero bosses and hero elites cast real Dota abilities from their kit every
     * BOSS_SKILL_INTERVAL seconds (rotation cursor per enemy, ability level scales
     * with the wave). If a kit fails to load, fall back to the old scripted skill.
     */
    private castBossSkill(): void {
        const hero = this.hero;
        if (!hero || hero.IsNull() || !hero.IsAlive()) return;
        for (const info of this.enemies.slice()) {
            if (!info.boss && !info.heroElite) continue;
            const unit = info.unit;
            if (!unit || unit.IsNull() || !unit.IsAlive()) continue;
            // Still casting / channeling the previous ability — don't queue another.
            if (info.castUntil !== undefined && this.runTime < info.castUntil) continue;
            if (unit.IsChanneling()) continue;
            const kit = info.kit;
            if (!kit || kit.length === 0) {
                this.castLegacySkill(info, hero);
                continue;
            }
            const start = info.skillIdx ?? 0;
            let cast = false;
            for (let n = 0; n < kit.length && !cast; n++) {
                const idx = (start + n) % kit.length;
                const skill = kit[idx];
                if (this.tryBossAbility(info, hero, skill)) {
                    info.skillIdx = (idx + 1) % kit.length;
                    print(`[roguelike] boss cast ${info.bossName ?? ""} -> ${skill.name} (${skill.label})`);
                    cast = true;
                }
            }
            if (!cast && info.kitBroken) {
                // None of the native abilities exist in this Dota build → old scripted skill.
                this.castLegacySkill(info, hero);
            }
        }
    }

    /**
     * Issue one native ability cast order from a boss towards the hero.
     * Returns true when the order was issued (the engine then handles cast point,
     * animation, VFX, sound, cooldown, damage and debuffs).
     */
    private tryBossAbility(info: EnemyInfo, hero: CDOTA_BaseNPC_Hero, skill: BossAbilityDef): boolean {
        const unit = info.unit;
        const bp = unit.GetAbsOrigin();
        const hp = hero.GetAbsOrigin();
        const dx = hp.x - bp.x;
        const dy = hp.y - bp.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > skill.range) return false;

        let ability: CDOTABaseAbility | undefined = undefined;
        if (unit.HasAbility(skill.name)) {
            ability = unit.FindAbilityByName(skill.name);
        } else {
            const [addedOk] = pcall(() => unit.AddAbility(skill.name));
            if (!addedOk) {
                info.kitBroken = true;
                return false;
            }
            ability = unit.FindAbilityByName(skill.name);
        }
        if (!ability || ability.IsNull() || ability.IsPassive()) {
            info.kitBroken = true;
            return false;
        }
        // Ability level ramps with the wave (wave 1-5 → 1, 6-10 → 2, 11-15 → 3, 16+ → cap).
        const lvl = Math.max(1, Math.min(skill.level, Math.ceil(this.wave / 5)));
        if (ability.GetLevel() !== lvl) ability.SetLevel(lvl);
        if (!ability.IsCooldownReady()) return false;
        if (unit.GetMana() < ability.GetManaCost(-1)) unit.SetMana(unit.GetMaxMana());
        if (!ability.IsFullyCastable()) return false;

        // Release any pinned force-attack so the cast order is not overridden.
        unit.SetForceAttackTarget(undefined);
        const order: ExecuteOrderOptions = {
            UnitIndex: unit.entindex(),
            OrderType: UnitOrder.CAST_NO_TARGET,
            AbilityIndex: ability.entindex(),
        };
        if (skill.kind === "target") {
            order.OrderType = UnitOrder.CAST_TARGET;
            order.TargetIndex = hero.entindex();
        } else if (skill.kind === "point") {
            order.OrderType = UnitOrder.CAST_POSITION;
            order.Position = Vector(hp.x, hp.y, hp.z);
        }
        const [ok] = pcall(() => {
            ExecuteOrderFromTable(order);
        });
        if (!ok) return false;
        info.castUntil = this.runTime + (skill.lock ?? 0.9);
        return true;
    }

    /** Old scripted skill (pull / summon / nova) — only used if a hero's native kit is missing. */
    private castLegacySkill(info: EnemyInfo, hero: CDOTA_BaseNPC_Hero): void {
        if (!info.bossSkill) return;
        const boss = info.unit;
        if (!boss || boss.IsNull() || !boss.IsAlive()) return;
        const bp = boss.GetAbsOrigin();
        const hp = hero.GetAbsOrigin();
        const dx = bp.x - hp.x;
        const dy = bp.y - hp.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        // Hero elites hit softer than real bosses (they come in groups).
        const power = info.boss ? 1 : 0.6;
        if (info.bossSkill === "pull") {
            if (dist < (info.boss ? 1400 : 1100)) {
                FindClearSpaceForUnit(hero, bp, true);
                print(`[roguelike] boss skill pull ${info.bossName}`);
            }
        } else if (info.bossSkill === "summon") {
            const n = info.boss ? 3 : 2;
            for (let i = 0; i < n; i++) this.spawnEnemy("npc_dota_creep_badguys_melee", false);
            print(`[roguelike] boss skill summon ${info.bossName}`);
        } else if (dist <= 800) {
            ApplyDamage({
                victim: hero,
                attacker: boss,
                damage: hero.GetMaxHealth() * 0.08 * power,
                damage_type: DamageTypes.MAGICAL,
            });
            const fx = ParticleManager.CreateParticle(
                "particles/units/heroes/hero_sniper/sniper_base_attack_explosion.vpcf",
                ParticleAttachment.ABSORIGIN_FOLLOW,
                hero,
            );
            Timers.CreateTimer(0.8, () => {
                ParticleManager.DestroyParticle(fx, false);
                ParticleManager.ReleaseParticleIndex(fx);
            });
            print(`[roguelike] boss skill nova ${info.bossName}`);
        }
    }

    /** Spawn one oversized Dota hero as an elite enemy (extra threat, not part of the wave quota). */
    private spawnHeroElite(): void {
        const hero = this.hero;
        if (!hero) return;
        const pool = HERO_ELITES.filter((d) => this.wave >= d.minWave);
        if (pool.length === 0) return;
        const def = pool[RandomInt(0, pool.length - 1)];
        const pos = this.spawnPoint(1000, 1400);
        const unit = CreateUnitByName(def.hero, pos, true, undefined, undefined, DotaTeam.BADGUYS);
        if (!unit || unit.IsNull()) {
            print(`[roguelike] failed to spawn hero elite ${def.hero}`);
            return;
        }
        unit.SetTeam(DotaTeam.BADGUYS);
        unit.SetModelScale(def.scale);
        const eliteStack = this.wave + def.power;
        this.scaleCreep(unit, eliteStack, heroHpBonusPct(eliteStack, this.difficulty.eliteHpMult));
        ExecuteOrderFromTable({
            UnitIndex: unit.entindex(),
            OrderType: UnitOrder.MOVE_TO_POSITION,
            Position: hero.GetAbsOrigin(),
        });
        this.enemies.push({ unit, boss: false, bossName: def.name, bossSkill: def.skill, heroElite: true, kit: def.kit, skillIdx: 0 });
        print(`[roguelike] hero elite spawn ${def.hero} (${def.name}) wave ${this.wave}`);
    }

    /**
     * Apply modifier_rogue_creep at the given stack and make the scaling take effect.
     *  - Hero units (elite heroes / bosses): engine percentage callbacks only re-evaluate
     *    after CalculateStatBonus(true). Without it every enemy stayed at the stack-0
     *    value (≈8.5% HP / 32% damage) — hero elites and bosses were paper-thin.
     *  - Regular creeps have no CalculateStatBonus; modifier_rogue_creep writes their
     *    scaled HP / base damage directly in its OnCreated timer.
     *  - hpPct / dmgPct come from the wave-table batch and stack on top of the wave scaling.
     */
    private scaleCreep(unit: CDOTA_BaseNPC, stack: number, hpPct = 0, dmgPct = 0): void {
        // Difficulty scales every enemy: regular creeps get HP + damage multipliers,
        // heroes (elites / bosses) already got an absolute HP target from the caller
        // and receive the damage multiplier here.
        const diff = this.difficulty;
        // Ramp the regular-creep multipliers in over waves 1..12 so early waves
        // stay fair for single-target builds; wave 12+ applies the full tier.
        const ramp = difficultyRamp(this.wave);
        const hpMult = 1 + (diff.hpMult - 1) * ramp;
        const dmgMult = 1 + (diff.dmgMult - 1) * ramp;
        const finalHpPct = unit.IsHero() ? hpPct : hpPct + (hpMult - 1) * 100;
        const finalDmgPct = dmgPct + (dmgMult - 1) * 100;
        const kv: { hpPct?: number; dmgPct?: number } = {};
        if (finalHpPct !== 0) kv.hpPct = finalHpPct;
        if (finalDmgPct !== 0) kv.dmgPct = finalDmgPct;
        const mod = unit.AddNewModifier(undefined, undefined, "modifier_rogue_creep", kv);
        if (mod !== undefined) mod.SetStackCount(stack);
        if (unit.IsHero()) unit.CalculateStatBonus(true);
        unit.SetHealth(unit.GetMaxHealth());
    }

    /** 通用主动技「闪避」：瞬间向后/远离最近敌人位移 380 码，并获得 0.5 秒 60% 减伤。 */
    private onDash(): void {
        if (!this.started || this.gameOver) return;
        if (this.offering || this.openingPending) return;
        const hero = this.hero;
        if (!hero || hero.IsNull() || !hero.IsAlive()) return;
        if (this.runTime < this.dashReadyAt) return;

        const hp = hero.GetAbsOrigin();
        let nearest: CDOTA_BaseNPC | undefined = undefined;
        let bestD2 = 900 * 900;
        for (const info of this.enemies) {
            const unit = info.unit;
            if (!unit || unit.IsNull() || !unit.IsAlive()) continue;
            const up = unit.GetAbsOrigin();
            const dx = up.x - hp.x;
            const dy = up.y - hp.y;
            const d2 = dx * dx + dy * dy;
            if (d2 < bestD2) {
                bestD2 = d2;
                nearest = unit;
            }
        }
        let dx = 0;
        let dy = 0;
        if (nearest !== undefined) {
            const up = nearest.GetAbsOrigin();
            dx = hp.x - up.x;
            dy = hp.y - up.y;
        } else {
            const f = hero.GetForwardVector();
            dx = f.x;
            dy = f.y;
        }
        let len = Math.sqrt(dx * dx + dy * dy);
        if (len < 0.001) {
            dx = this.center.x - hp.x;
            dy = this.center.y - hp.y;
            len = Math.sqrt(dx * dx + dy * dy);
        }
        if (len < 0.001) {
            dx = 1;
            dy = 0;
            len = 1;
        }
        let nx = hp.x + (dx / len) * DASH_DISTANCE;
        let ny = hp.y + (dy / len) * DASH_DISTANCE;
        const cdx = nx - this.center.x;
        const cdy = ny - this.center.y;
        const cd = Math.sqrt(cdx * cdx + cdy * cdy);
        const maxR = ARENA_BOUND_RADIUS - 10;
        if (cd > maxR) {
            const k = maxR / cd;
            nx = this.center.x + cdx * k;
            ny = this.center.y + cdy * k;
        }
        const dest = Vector(nx, ny, hp.z);
        FindClearSpaceForUnit(hero, dest, true);
        hero.AddNewModifier(hero, undefined, "modifier_rogue_dash_guard", { duration: DASH_GUARD_TIME });
        this.dashReadyAt = this.runTime + DASH_COOLDOWN;
        this.publishState();
        print(`[roguelike] dash ${Math.round(hp.x)},${Math.round(hp.y)} -> ${Math.round(nx)},${Math.round(ny)}`);
    }

    /** Radial clamp: stops the hero at ARENA_BOUND_RADIUS so he never walks into the rock wall. */
    private clampHeroToArena(hero: CDOTA_BaseNPC_Hero): void {
        const p = hero.GetAbsOrigin();
        const c = this.center;
        const dx = p.x - c.x;
        const dy = p.y - c.y;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d <= ARENA_BOUND_RADIUS) return;
        const k = ARENA_BOUND_RADIUS / d;
        hero.SetAbsOrigin(Vector(c.x + dx * k, c.y + dy * k, p.z));
        ExecuteOrderFromTable({
            UnitIndex: hero.entindex(),
            OrderType: UnitOrder.STOP,
        });
    }

    private spawnPoint(radiusMin: number, radiusMax: number): Vector {
        const hero = this.hero!;
        const origin = hero.GetAbsOrigin();
        const center = this.center;
        const angle = RandomFloat(0, 2 * Math.PI);
        const r = RandomFloat(radiusMin, radiusMax);
        let x = origin.x + Math.cos(angle) * r;
        let y = origin.y + Math.sin(angle) * r;

        // Keep spawns on the flat arena floor. The rim (r >= 2330) is raised cliff
        // terrain, so a radial clamp (not just a square one) is required: a corner
        // spawn clamped only by x/y could land on the cliff and get stuck forever.
        const dx = x - center.x;
        const dy = y - center.y;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d > SPAWN_RADIUS_MAX) {
            const k = SPAWN_RADIUS_MAX / d;
            x = center.x + dx * k;
            y = center.y + dy * k;
        }

        return Vector(x, y, origin.z);
    }

    private spawnEnemy(unitName: string, boss: boolean, opts?: SpawnOpts): void {
        const hero = this.hero;
        if (!hero) return;

        // Spawn batches from the wave table carry opts (hp/dmg %, gold, archetype).
        // No opts = classic boss-skill summon creep (plain chaser).
        const arch: EnemyArchetype = boss
            ? "normal"
            : opts
                ? (opts.arch !== undefined ? opts.arch : defaultArchetype(unitName))
                : "normal";
        const pos = this.spawnPoint(boss ? 900 : 1200, boss ? 1100 : 1600);
        const unit = CreateUnitByName(unitName, pos, true, undefined, undefined, DotaTeam.BADGUYS);
        if (!unit || unit.IsNull()) {
            print(`[roguelike] failed to spawn ${unitName}`);
            return;
        }

        unit.SetTeam(DotaTeam.BADGUYS);
        if (boss) {
            unit.SetModelScale(BOSS_SCALE);
        }
        if (arch === "flyer") {
            // Harpies are the fast runners: +30% base move speed on top of the creep bonus.
            unit.SetBaseMoveSpeed(unit.GetBaseMoveSpeed() * FLYER_SPEED_MULT);
        }

        const stack = this.wave
            + (boss ? BOSS_EXTRA_STACKS : 0)
            + (opts && opts.stackDelta ? opts.stackDelta : 0);
        this.scaleCreep(
            unit,
            stack,
            opts && opts.hpPct ? opts.hpPct : 0,
            opts && opts.dmgPct ? opts.dmgPct : 0,
        );

        if (arch !== "turret") {
            // Stationary turrets never move. For everyone else: walk toward the hero.
            // A target order (ATTACK_TARGET) is rejected while the hero is outside the
            // team's vision, but a position order always works; the unit auto-attacks
            // the hero once it is in range.
            ExecuteOrderFromTable({
                UnitIndex: unit.entindex(),
                OrderType: UnitOrder.MOVE_TO_POSITION,
                Position: hero.GetAbsOrigin(),
            });
        }

        this.enemies.push({
            unit,
            boss,
            arch,
            gold: opts && opts.gold ? opts.gold : undefined,
        });
        if (boss) this.bossActive = true;
        this.publishState();
    }

    private onEntityKilled(event: EntityKilledEvent): void {
        if (!this.started || this.gameOver) return;
        const hero = this.hero;
        if (!hero) return;

        const killed = type(event.entindex_killed) === "number"
            ? EntIndexToHScript(event.entindex_killed) as CDOTA_BaseNPC | undefined
            : undefined;
        if (!killed) return;

        let idx = -1;
        for (let i = 0; i < this.enemies.length; i++) {
            if (this.enemies[i].unit === killed) {
                idx = i;
                break;
            }
        }
        if (idx < 0) return;

        const info = this.enemies[idx];
        this.enemies.splice(idx, 1);
        if (info.boss || info.heroElite) {
            // The client builds its death ragdoll from the unit's current wearables,
            // and those clientside weapon pieces survive the later RemoveSelf()
            // (giant swords / ERROR models left on the ground). Strip them now,
            // before the client snapshots the corpse.
            this.removeChildProps(killed);
        }
        if (info.boss) {
            this.bossActive = false;
            this.bossName = "";
            this.bossSkillElapsed = 0;
        }

        // entindex_attacker can be an invalid "void" value when a unit dies
        // without a normal attacker (e.g. script Kill) — only convert numbers.
        let attacker: CDOTA_BaseNPC | undefined = undefined;
        if (type(event.entindex_attacker) === "number") {
            attacker = EntIndexToHScript(event.entindex_attacker) as CDOTA_BaseNPC;
        }
        if (attacker === hero) {
            this.kills += 1;
            this.notifyQuestKill();
            if (this.runContract) {
                if (this.runContract.id === "contract_blood") {
                    const pct = info.boss || info.heroElite ? 0.15 : 0.02;
                    hero.Heal(hero.GetMaxHealth() * pct, undefined);
                } else if (this.runContract.id === "contract_greed") {
                    hero.ModifyGold(4, false, ModifyGoldReason.UNSPECIFIED);
                }
            }
            if (this.runOmen) {
                const gold = (this.runOmen.killGold ?? 0) + (info.boss ? (this.runOmen.bossKillGold ?? 0) : 0);
                if (gold > 0) hero.ModifyGold(gold, false, ModifyGoldReason.UNSPECIFIED);
            }
            // Wave-table batches can carry their own flat bonus gold.
            if (info.gold && info.gold > 0) {
                hero.ModifyGold(info.gold, false, ModifyGoldReason.UNSPECIFIED);
            }
            if (info.heroElite) {
                // Hero elites are mini-bosses: a small gold bounty on top of the normal kill reward.
                const eliteGold = 50 + this.wave * 8;
                hero.ModifyGold(eliteGold, false, ModifyGoldReason.UNSPECIFIED);
                print(`[roguelike] hero elite ${info.bossName ?? ""} killed (+${eliteGold} gold)`);
            }
            if (info.boss) {
                hero.Heal(hero.GetMaxHealth() * 0.25, undefined);
                ScreenShake(killed.GetAbsOrigin(), 20, 120, 0.5, 3000, 0, true);
                // Mini bosses drop 1 loot draft, the final boss of a block (W20/40…)
                // drops 2 drafts and pays extra gold on top of the native bounty.
                const tier = info.bossTier ?? "normal";
                const rewardCount = tier === "final" ? 2 : 1;
                this.pendingBossRewards = (this.pendingBossRewards ?? 0) + rewardCount;
                if (tier === "mini") hero.ModifyGold(150, false, ModifyGoldReason.UNSPECIFIED);
                if (tier === "final") hero.ModifyGold(300, false, ModifyGoldReason.UNSPECIFIED);
                print(`[roguelike] boss ${info.bossName ?? ""} (${tier}) killed -> ${rewardCount} boss reward(s) queued`);
                // Boss loot, upgrade draft and the shop shelf are resolved in ONE
                // post-wave pause — do not open a popup while the wave is still running.
            }
        }

        this.publishState();
        // Dota hero-class units (enemy hero elites / bosses created with
        // CreateUnitByName) never auto-remove their ragdoll on death; clean the
        // corpse up shortly after the kill instead of leaving it on the arena.
        this.scheduleCorpseCleanup(killed, !!(info.boss || info.heroElite));
    }

    /** Hide a dead enemy unit's corpse after a short beat (heroes linger a bit longer). */
    private scheduleCorpseCleanup(unit: CDOTA_BaseNPC, isHeroUnit: boolean): void {
        if (!unit || unit.IsNull()) return;
        Timers.CreateTimer(isHeroUnit ? 1.2 : 0.8, () => {
            if (unit && !unit.IsNull() && !unit.IsAlive()) {
                // Wearables are bonemerged children: they are NOT deleted with the unit.
                this.removeChildProps(unit);
                unit.RemoveSelf();
            }
        });
    }

    /**
     * Hero damage feedback (floating numbers / crit flag) + the native
     * Assassinate AOE upgrade. NOTE: popups must run regardless of upgrades.
     */
    private onEntityHurt(event: EntityHurtEvent): void {
        if (!this.started || this.gameOver) return;
        const hero = this.hero;
        if (!hero || hero.IsNull() || !hero.IsAlive()) return;
        if (event.entindex_attacker !== hero.entindex()) return;
        const victim = type(event.entindex_killed) === "number"
            ? EntIndexToHScript(event.entindex_killed) as CDOTA_BaseNPC | undefined
            : undefined;
        if (!victim || victim.IsNull()) return;
        if (event.damage > 0 && victim.GetTeamNumber() !== hero.GetTeamNumber()) {
            this.queuePopup(victim, event.damage, consumeCritHit(victim));
        }
        if ((this.upgradeLevels["assassinate_aoe"] ?? 0) <= 0) return;
        if (type(event.entindex_inflictor) !== "number") return;
        const inflictor = EntIndexToHScript(event.entindex_inflictor);
        if (!inflictor) return;
        const abil = inflictor as unknown as { GetAbilityName?: () => string };
        if (abil.GetAbilityName === undefined) return;
        if (abil.GetAbilityName() !== "sniper_assassinate") return;
        if (this.runTime - this.lastAssassinateAoe < 0.4) return;
        this.lastAssassinateAoe = this.runTime;
        const pos = victim.GetAbsOrigin();
        const enemies = FindUnitsInRadius(
            hero.GetTeamNumber(),
            pos,
            undefined,
            550,
            UnitTargetTeam.ENEMY,
            UnitTargetType.BASIC | UnitTargetType.HERO,
            UnitTargetFlags.NONE,
            FindOrder.ANY,
            false,
        );
        const aoeDmg = scaleProcDamage(hero, event.damage);
        for (const enemy of enemies) {
            if (!enemy || enemy.IsNull() || enemy === victim || !enemy.IsAlive()) continue;
            // 给范围内每个敌人各打一发暗杀弹道（从英雄 → 该敌人）。
            fxAssassinateBeam(hero.GetAbsOrigin(), enemy.GetAbsOrigin());
            fireAssassinateBolt(hero, enemy, aoeDmg);
        }
        print(`[roguelike] assassinate AOE dmg=${event.damage}`);
    }

    /** Called for every kill credited to the hero (quest upgrade progress). */
    private notifyQuestKill(): void {
        const hero = this.hero;
        if (!hero) return;
        const m = hero.FindModifierByName("modifier_rogue_hunter_quest") as unknown as
            { OnRogueKill?: () => void } | undefined;
        if (m && m.OnRogueKill) m.OnRogueKill();
    }

    /** Merge damage instances per victim within the tick; flushed to the HUD. */
    private queuePopup(victim: CDOTA_BaseNPC, amount: number, crit: boolean): void {
        for (const p of this.pendingPopups) {
            if (p.victim === victim) {
                p.amount += amount;
                p.crit = p.crit || crit;
                return;
            }
        }
        if (this.pendingPopups.length < 48) this.pendingPopups.push({ victim, amount, crit });
    }

    private flushPopups(): void {
        if (this.pendingPopups.length === 0) return;
        const list = this.pendingPopups;
        this.pendingPopups = [];
        const player = PlayerResource.GetPlayer(PLAYER_ID);
        if (!player) return;
        for (const p of list) {
            if (!p.victim || p.victim.IsNull()) continue;
            const pos = p.victim.GetAbsOrigin();
            CustomGameEventManager.Send_ServerToPlayer(player, "rogue_popup", {
                x: pos.x,
                y: pos.y,
                z: pos.z + 120,
                amount: Math.max(1, Math.round(p.amount)),
                crit: p.crit ? 1 : 0,
            });
        }
    }

    private clearEnemiesNoReward(): void {
        const list = this.enemies;
        this.enemies = [];
        this.bossActive = false;
        this.bossName = "";
        this.bossSkillElapsed = 0;
        for (const info of list) {
            const unit = info.unit;
            if (unit && !unit.IsNull()) {
                unit.RemoveModifierByName("modifier_stunned");
                unit.Kill(undefined, undefined);
                // Hero-class units leave a persistent corpse unless removed explicitly,
                // and their wearables would be orphaned by the removal.
                this.removeChildProps(unit);
                unit.RemoveSelf();
            }
        }
    }

    // ------------------------------------------------------------------
    // XP / levels / upgrade offers
    // ------------------------------------------------------------------

    /** Every N cleared waves an upgrade is offered. */
    private static readonly UPGRADE_EVERY_WAVES = 1;

    /**
     * End of a wave — called only once the whole quota spawned and all of them
     * are dead (no leftover cleanup). Every N waves an upgrade choice appears
     * in the side panel; the game keeps running — no pause.
     */
    private onWaveCleared(): void {
        const hero = this.hero;
        // Every cleared wave refreshes the 6-slot shop shelf for free.
        this.shopRefreshesThisWave = 0;
        this.rollShopStockNow(this.wave + 1);

        if (hero && hero.IsAlive()) {
            // Baseline sustain: recover 20% max HP after clearing a wave, so
            // chip damage from hazard / one bad fight does not snowball a run
            // into a death-spiral before the next wave even starts.
            hero.Heal(hero.GetMaxHealth() * 0.20, undefined);
            // 铁壁契约：清完一波再额外回复 12% 最大生命。
            if (this.runContract && this.runContract.id === "contract_bulwark") {
                hero.Heal(hero.GetMaxHealth() * 0.12, undefined);
            }
        }
        if (hero && hero.IsAlive() && this.runOmen && (this.runOmen.waveHealPct ?? 0) > 0) {
            hero.Heal(hero.GetMaxHealth() * (this.runOmen.waveHealPct ?? 0) / 100, undefined);
        }
        if (this.wave % GameMode.UPGRADE_EVERY_WAVES !== 0) return;
        // A draft that is still unpicked must NOT be overwritten: queue it and
        // show it as soon as the player picks the current one.
        this.pendingOffers = (this.pendingOffers ?? 0) + 1;
        this.pumpNext();
    }

    /** Show the next queued draft (boss loot first, then upgrade offers). */
    private pumpNext(): void {
        if (this.gameOver || this.offering || this.openingPending) return;
        if ((this.pendingBossRewards ?? 0) > 0) {
            this.pendingBossRewards -= 1;
            this.offerBossReward();
            return;
        }
        if ((this.pendingOffers ?? 0) > 0) {
            this.pendingOffers -= 1;
            this.offerSupplyDraft(true);
        }
    }

    /** First draft of every run: pick a difficulty tier (freeze wave until picked). */
    private offerDifficultyDraft(): void {
        const ids: string[] = [];
        const options: RogueOfferOption[] = [];
        for (const d of DIFFICULTIES) {
            ids.push("difficulty_" + d.id);
            const hpDisp = Math.round(d.hpMult * 100) / 100;
            const dmgDisp = Math.round(d.dmgMult * 100) / 100;
            options.push({
                id: "difficulty_" + d.id,
                name: d.name,
                desc: d.desc + " 敌人生命 ×" + hpDisp + " · 伤害 ×" + dmgDisp + " · 英雄精英上限 " + d.eliteCap,
                level: 0,
                maxLevel: 1,
                rarity: d.id === "nightmare" ? 2 : d.id === "hard" ? 1 : 0,
                evolves: false,
                icon: d.icon,
                tags: ["难度", d.tagline],
            });
        }
        this.openingPending = true;
        this.draftKind = "difficulty";
        this.offeredIds = ids;
        this.offering = true;
        this.offerOptions = options;
        this.sendOffer();
        this.publishState();
    }

    /** Second draft of every run: pick a hero (狙击手 / 剑圣 / 幻影刺客). */
    private offerHeroDraft(): void {
        const ids: string[] = [];
        const options: RogueOfferOption[] = [];
        for (const h of HEROES) {
            const id = "hero_" + h.id;
            ids.push(id);
            options.push({
                id,
                name: h.name + " · " + h.role,
                desc: h.desc,
                level: 0,
                maxLevel: 1,
                rarity: h.melee ? 1 : 0,
                evolves: false,
                icon: h.icon,
                tags: ["英雄", h.role],
            });
        }
        this.openingPending = true;
        this.draftKind = "hero";
        this.offeredIds = ids;
        this.offering = true;
        this.offerOptions = options;
        this.sendOffer();
        this.publishState();
    }

    /** Opening draft: pick a 流派 (combat style) + its unique upgrade + starter item. */
    private offerOpeningDraft(): void {
        const ids: string[] = [];
        const options: RogueOfferOption[] = [];
        for (const style of stylesForHero(this.heroId)) {
            const def = findUpgrade(style.uniqueUpgrade);
            if (!def) continue;
            ids.push(def.id);
            options.push({
                id: def.id,
                name: style.name + " · " + def.name,
                desc: style.tagline + " 开局赠送【" + style.startingItemName + "】。独特强化：" + upgradeDesc(def.id, 1),
                level: 0,
                maxLevel: def.maxLevel,
                rarity: def.rarity,
                evolves: false,
                icon: def.icon,
                tags: ["流派", ...style.shopTags, ...def.tags],
            });
        }
        if (options.length === 0) return;
        this.openingPending = true;
        this.draftKind = "opening";
        this.offeredIds = ids;
        this.offering = true;
        this.offerOptions = options;
        this.sendOffer();
    }

    /** Final run-start draft: pick one pure-positive rule-changing 契约. */
    private offerContractDraft(): void {
        const ids: string[] = [];
        const options: RogueOfferOption[] = [];
        for (const c of RUN_CONTRACTS) {
            ids.push(c.id);
            options.push({
                id: c.id,
                name: c.name,
                desc: c.desc,
                level: 0,
                maxLevel: 1,
                rarity: 1,
                evolves: false,
                icon: c.icon,
                tags: c.tags,
            });
        }
        if (options.length === 0) {
            this.openingPending = false;
            this.finishOffer();
            return;
        }
        this.openingPending = true;
        this.draftKind = "contract";
        this.offeredIds = ids;
        this.offering = true;
        this.offerOptions = options;
        this.sendOffer();
        this.publishState();
    }

    private clearPaArcanaLook(): void {
        for (const pfx of this.paLookParticles) {
            ParticleManager.DestroyParticle(pfx, false);
            ParticleManager.ReleaseParticleIndex(pfx);
        }
        this.paLookParticles = [];
        for (const slot of this.paOfficialParticles) {
            ParticleManager.DestroyParticle(slot.id, false);
            ParticleManager.ReleaseParticleIndex(slot.id);
        }
        this.paOfficialParticles = [];
        if (this.paAmbientParticle !== undefined && this.paAmbientParticle !== 0) {
            ParticleManager.DestroyParticle(this.paAmbientParticle, false);
            ParticleManager.ReleaseParticleIndex(this.paAmbientParticle);
        }
        this.paAmbientParticle = undefined;
        if (this.paWeaponProp && !this.paWeaponProp.IsNull()) {
            this.paWeaponProp.RemoveSelf();
        }
        this.paWeaponProp = undefined;
        // A prop whose parent hero was replaced/removed is orphaned in place
        // (Source 2 un-parents children instead of deleting them) — sweep stragglers.
        this.removeOrphanPaWeaponProps();
    }

    /** Deletes every Arcana weapon prop that is no longer bonemerged to the current hero. */
    private removeOrphanPaWeaponProps(): void {
        const hero = this.hero;
        const heroIdx = hero && !hero.IsNull() ? hero.entindex() : -1;
        for (const ent of Entities.FindAllByModel(PA_ARCANA_WEAPON_MODEL)) {
            if (!ent || ent.IsNull()) continue;
            if (ent === this.paWeaponProp) continue;
            const parent = ent.GetMoveParent();
            const parentIdx = parent && !parent.IsNull() ? parent.entindex() : -1;
            if (parentIdx !== heroIdx || heroIdx < 0) {
                print(`[roguelike] removed orphan arcana weapon prop ${ent.entindex()} (parent=${parentIdx})`);
                ent.RemoveSelf();
            }
        }
    }

    /**
     * ReplaceHeroWith bypasses npc_heroes_custom.txt, so the engine still
     * spawns base PA's default dota_item_wearable entities (stock scythe,
     * daggers, helmet, shoulders, cape) — and in a normal (non-tools) game the
     * player's own loadout as well, sometimes a second or two after the hero
     * appears. Remove everything except the head/face mesh:
     *  - fixed stock model list (also catches parentless stragglers),
     *  - any wearable whose move parent is our hero and whose model is not the head.
     */
    private removePaStockWearables(): void {
        for (const model of PA_STOCK_WEARABLE_MODELS) {
            const list = Entities.FindAllByModel(model);
            if (!list) continue;
            for (const ent of list) {
                if (ent && !ent.IsNull()) ent.RemoveSelf();
            }
        }
        const hero = this.hero;
        if (!hero || hero.IsNull()) return;
        const heroIdx = hero.entindex();
        for (const ent of Entities.FindAllByClassname("dota_item_wearable")) {
            if (!ent || ent.IsNull()) continue;
            const parent = ent.GetMoveParent();
            if (!parent || parent.IsNull() || parent.entindex() !== heroIdx) continue;
            if (ent.GetModelName() === PA_STOCK_HEAD_MODEL) continue;
            print(`[roguelike] removed stray wearable ${ent.GetModelName()} on PA`);
            ent.RemoveSelf();
        }
    }

    /**
     * Source 2 does NOT delete bonemerged children when their parent unit is
     * removed: a dead hero elite's sword (dota_item_wearable) and other child
     * props stay behind as giant floating weapons / ERROR models on the ground.
     * Delete the children explicitly before removing the unit.
     */
    private removeChildProps(unit: CDOTA_BaseNPC): void {
        let child = unit.FirstMoveChild();
        let guard = 0;
        while (child !== undefined && child !== null && guard < 64) {
            guard++;
            const next = child.NextMovePeer();
            const cls = child.GetClassname();
            if (cls === "dota_item_wearable" || cls === "prop_dynamic") {
                child.RemoveSelf();
            }
            child = next;
        }
    }

    /**
     * Periodic visual hygiene (twice a second): orphaned wearables/props left by
     * removed enemy heroes, the engine's own error-model placeholders, and late
     * default wearables on the Arcana PA.
     */
    private sweepVisualGarbage(): void {
        for (const ent of Entities.FindAllByClassname("dota_item_wearable")) {
            if (!ent || ent.IsNull()) continue;
            const parent = ent.GetMoveParent();
            if (!parent || parent.IsNull()) {
                print(`[roguelike] removed orphan wearable ${ent.GetModelName()} ${ent.entindex()}`);
                ent.RemoveSelf();
            }
        }
        this.removeOrphanPaWeaponProps();
        const errors = Entities.FindAllByModel("models/error.vmdl");
        for (const ent of errors) {
            if (!ent || ent.IsNull()) continue;
            const key = ent.entindex();
            if (this.reportedErrorModels[key] === true) continue;
            this.reportedErrorModels[key] = true;
            const parent = ent.GetMoveParent();
            const p = ent.GetAbsOrigin();
            print(`[roguelike] ERROR model on ${ent.GetClassname()} #${key} parent=${parent && !parent.IsNull() ? parent.GetClassname() : "none"} at ${p.x},${p.y},${p.z}`);
        }
        if (this.heroId === "phantom_assassin") this.removePaStockWearables();
    }
    private reportedErrorModels: Record<number, boolean> = {};

    /** Spawns the official Arcana weapon model and bone-merges it onto the hero. */
    private spawnPaArcanaWeapon(hero: CDOTA_BaseNPC_Hero): void {
        const ent = SpawnEntityFromTableSynchronous("prop_dynamic", {
            model: PA_ARCANA_WEAPON_MODEL,
            origin: hero.GetAbsOrigin(),
            angles: hero.GetAngles(),
        });
        if (!ent || ent.IsNull()) return;
        (ent as any).SetParent(hero, "!bonemerge");
        this.paWeaponProp = ent;
    }

    /** Keeps both official Arcana blade emitters locked to the moving weapon attachments. */
    private updatePaArcanaFlames(hero: CDOTA_BaseNPC_Hero): void {
        for (const slot of this.paOfficialParticles) {
            this.setOfficialArcanaTransform(slot.id, hero, slot.attach);
        }
    }

    /** Dedicated fast loop: main onTick is 0.25 s (4 Hz), far too slow to track weapon swings without visible lag. */
    private ensurePaArcanaFlameLoop(): void {
        if (this.paArcanaFlameLoopRunning) return;
        this.paArcanaFlameLoopRunning = true;
        Timers.CreateTimer(0.03, () => {
            if (!this.paArcanaFlameLoopRunning) return 0.03;
            const hero = this.hero;
            if (hero && !hero.IsNull() && hero.IsAlive()) this.updatePaArcanaFlames(hero);
            return 0.03;
        });
    }

    /** Locks an official Arcana emitter's CP0/CP4 to a weapon attachment (position + rotation). */
    private setOfficialArcanaTransform(id: ParticleID, hero: CDOTA_BaseNPC_Hero, attach: string): void {
        const aid = hero.ScriptLookupAttachment(attach);
        if (aid <= 0) return;
        const p = hero.GetAttachmentOrigin(aid);
        const a = hero.GetAttachmentAngles(aid);
        const q = QAngle(a.x, a.y, a.z);
        ParticleManager.SetParticleControlTransform(id, 0, p, q);
        // CP4 is the snapshot's local-space basis: keep its position at the system origin
        // and rotate it with the weapon attachment so the snapshot turns with the blade.
        ParticleManager.SetParticleControlTransform(id, 4, Vector(0, 0, 0), q);
    }

    /** Official Manifold Paradox blade flames: snapshot emits along both weapon blades. */
    private spawnOfficialArcanaParticles(hero: CDOTA_BaseNPC_Hero): void {
        const add = (path: string, attach: string): void => {
            const id = ParticleManager.CreateParticle(path, ParticleAttachment.WORLDORIGIN, undefined);
            if (id === undefined || id === 0) return;
            ParticleManager.SetParticleControl(id, 26, Vector(100, 0, 0));
            // Official semantics: CP6 = the weapon item entity whose bones feed the snapshot.
            if (PA_ARCANA_SNAPSHOT_CP6 && this.paWeaponProp && !this.paWeaponProp.IsNull()) {
                ParticleManager.SetParticleControlEnt(
                    id, 6, this.paWeaponProp, ParticleAttachment.ABSORIGIN_FOLLOW, "",
                    this.paWeaponProp.GetAbsOrigin(), true,
                );
            }
            this.setOfficialArcanaTransform(id, hero, attach);
            this.paOfficialParticles.push({ id, attach });
        };
        add(PA_ARCANA_OFFICIAL_BLADE_L, "attach_attack1");
        add(PA_ARCANA_OFFICIAL_BLADE_R, "attach_attack2");
        this.spawnOfficialArcanaAmbient(hero);
        this.ensurePaArcanaFlameLoop();
    }

    /** Official whole-body ambient: ribbons/embers driven from both legs and hands (CP0..3). */
    private spawnOfficialArcanaAmbient(hero: CDOTA_BaseNPC_Hero): void {
        const id = ParticleManager.CreateParticle(
            PA_ARCANA_OFFICIAL_AMBIENT,
            ParticleAttachment.ABSORIGIN_FOLLOW,
            hero
        );
        if (id === undefined || id === 0) return;
        ParticleManager.SetParticleControl(id, 26, Vector(100, 0, 0));
        const limbs: [number, string][] = [
            [0, "attach_leg_r"],
            [1, "attach_leg_l"],
            [2, "attach_hand_r"],
            [3, "attach_hand_l"],
        ];
        for (const [cp, att] of limbs) {
            ParticleManager.SetParticleControlEnt(
                id,
                cp,
                hero,
                ParticleAttachment.POINT_FOLLOW,
                att,
                hero.GetAbsOrigin(),
                true
            );
        }
        // Official config: CP6 = "parent" (the hero) feeds the body snapshot (pa_arcana.vsnap).
        if (PA_ARCANA_SNAPSHOT_CP6) {
            ParticleManager.SetParticleControlEnt(
                id, 6, hero, ParticleAttachment.ABSORIGIN_FOLLOW, "", hero.GetAbsOrigin(), true,
            );
        }
        this.paAmbientParticle = id;
    }

    /**
     * Applies the official PA "Manifold Paradox" Arcana look:
     *  - pa_arcana.vmdl body + "arcana" activity modifier,
     *  - removes stock weapon/daggers/shoulders/cape (but keeps the stock
     *    head/face model — pa_arcana.vmdl body has no face),
     *  - bone-merges the official pa_arcana_weapons.vmdl twin blades onto the
     *    hero (weapon0_0 / weapon_L),
     *  - spawns the official blade flame / ambient particles attached to
     *    attach_attack1 / attach_attack2 (children of the Arcana weapon bones).
     * Native RespawnHero resets the visual model, so reviveHero calls this
     * again (with forceModel=true) to reapply the body, weapon and idle pose.
     */
    private applyPaArcanaLook(hero: CDOTA_BaseNPC_Hero, resetPose: boolean, forceModel = false): void {
        if (!hero || hero.IsNull()) return;
        // After RespawnHero the visual model can revert to stock even though
        // GetModelName() still reports the Arcana path; force re-apply on revive.
        if (forceModel || hero.GetModelName() !== PA_ARCANA_MODEL) {
            hero.SetOriginalModel(PA_ARCANA_MODEL);
            hero.SetModel(PA_ARCANA_MODEL);
        }
        hero.AddActivityModifier("arcana");
        if (resetPose) hero.SetSequence(PA_ARCANA_IDLE_SEQ);
        this.clearPaArcanaLook();
        this.removePaStockWearables();
        this.spawnPaArcanaWeapon(hero);
        this.spawnOfficialArcanaParticles(hero);
        // Wearables can finish spawning a moment after ReplaceHeroWith; sweep again.
        for (const delay of [0.05, 0.3, 0.8]) {
            Timers.CreateTimer(delay, () => {
                if (!this.hero || this.hero.IsNull() || this.hero !== hero) return;
                this.removePaStockWearables();
                if (!this.paWeaponProp || this.paWeaponProp.IsNull()) {
                    this.spawnPaArcanaWeapon(hero);
                }
            });
        }
    }

    /** Swap the native hero during the hero draft (keeps position/gold/camera). */
    private switchHeroForDraft(def: HeroDef): void {
        const oldHero = this.hero;
        if (oldHero && !oldHero.IsNull()) {
            this.removeAllItems(oldHero);
        }
        const hero = PlayerResource.ReplaceHeroWith(PLAYER_ID, def.heroName, 0, 0);
        if (!hero) return;
        if (oldHero && !oldHero.IsNull()) oldHero.RemoveSelf();
        this.hero = hero;
        this.ownedSkills = [];
        this.skillDrought = 0;
        this.currentSupplyCards = [];
        if (hero.FindAbilityByName("ability_rogue_bolt") === undefined) hero.AddAbility("ability_rogue_bolt");
        FindClearSpaceForUnit(hero, this.center, true);
        if (hero.FindModifierByName(def.baseModifier) === undefined) {
            hero.AddNewModifier(hero, undefined, def.baseModifier, {});
        }
        hero.CalculateStatBonus(true);
        hero.SetHealth(hero.GetMaxHealth());
        hero.SetGold(0, false);
        this.resetHeroAbilities(hero);
        // Client-side wearables cannot be removed by server scripts; ask the
        // client (again — Precache may be too early for the replicated convar)
        // to render them server-side so the sweep below can delete the stock ones.
        suppressClientsideWearables();
        if (def.heroName === "npc_dota_hero_phantom_assassin") {
            this.applyPaArcanaLook(hero, true);
        } else {
            this.clearPaArcanaLook();
        }
        this.publishState();
        print(`[roguelike] hero switched to ${def.id} (${def.heroName})`);
    }

    private getFreeRerolls(): number {
        return 1 + (this.runOmen && this.runOmen.extraReroll ? this.runOmen.extraReroll : 0);
    }

    private getRerollCost(): number {
        return this.rerollsUsed < this.getFreeRerolls() ? 0 : 100;
    }

    private sendOffer(): void {
        const player = PlayerResource.GetPlayer(PLAYER_ID);
        if (player) {
            const cost = this.getRerollCost();
            const hero = this.hero;
            const rerollable = this.draftKind === "upgrade" || this.draftKind === "boss";
            const canReroll = rerollable
                && (cost === 0 || (hero !== undefined && hero.GetGold() >= cost));
            const supply = this.draftKind === "upgrade";
            const ownedSkills: RogueSkillSlot[] = [];
            if (supply) {
                for (const s of this.ownedSkills) {
                    const def = findSkill(s.id);
                    if (!def) continue;
                    ownedSkills.push({
                        id: def.id,
                        name: def.name,
                        level: s.level,
                        maxLevel: MAX_SKILL_LEVEL,
                        icon: def.icon,
                        kind: def.kind,
                        desc: def.desc,
                    });
                }
            }
            CustomGameEventManager.Send_ServerToPlayer(player, "rogue_offer", {
                count: this.offerOptions.length,
                options: this.offerOptions,
                rerollCost: rerollable ? cost : -1,
                canReroll: canReroll ? 1 : 0,
                supply: supply ? 1 : 0,
                ownedSkills,
            });
        }
    }

    private getUpgradeLevel(id: string): number {
        return this.upgradeLevels[id] ?? 0;
    }

    /**
     * Post-wave supply draft: 3 cards mixing random skills and normal upgrades.
     * The shop shelf is rendered alongside these cards by the HUD; picks are only
     * committed when the player presses 出发 (rogue_supply_confirm).
     */
    private offerSupplyDraft(advanceDrought: boolean): void {
        if (this.gameOver) return;
        const hero = this.hero;
        if (!hero || !hero.IsAlive()) return;

        const favored = this.runStyle ? this.runStyle.upgradeTags : [];
        if (advanceDrought) this.supplyWave = this.wave;
        const cards = rollSupplyOffer({
            upgradeLevels: this.upgradeLevels,
            ownedSkills: this.ownedSkills,
            heroId: this.heroId,
            wave: this.supplyWave,
            drought: this.skillDrought,
            rng: this.rng,
            favoredTags: favored,
        });
        if (cards.length === 0) {
            this.offering = false;
            this.offeredIds = [];
            this.offerOptions = [];
            this.currentSupplyCards = [];
            this.draftKind = "none";
            return;
        }
        if (advanceDrought) {
            this.skillDrought = offerHasSkillCard(cards) ? 0 : this.skillDrought + 1;
        }

        const options: RogueOfferOption[] = [];
        const offered: string[] = [];
        for (const card of cards) {
            if (card.kind === "skill" && card.skillDef) {
                const def = card.skillDef;
                options.push({
                    id: def.id,
                    name: def.name,
                    desc: def.desc,
                    level: card.level,
                    maxLevel: MAX_SKILL_LEVEL,
                    rarity: def.rarity,
                    evolves: false,
                    icon: def.icon,
                    tags: card.tags,
                    isSkill: 1,
                    needsReplace: card.needsReplace ? 1 : 0,
                });
            } else if (card.upgradeDef) {
                const def = card.upgradeDef;
                const cur = this.getUpgradeLevel(def.id);
                options.push({
                    id: def.id,
                    name: def.name,
                    desc: upgradeDesc(def.id, cur + 1),
                    level: cur,
                    maxLevel: def.maxLevel,
                    rarity: def.rarity,
                    evolves: def.maxLevel > 1 && cur + 1 >= def.maxLevel,
                    icon: def.icon,
                    tags: def.tags,
                });
            }
            offered.push(card.id);
        }

        this.currentSupplyCards = cards;
        this.offeredIds = offered;
        this.offering = true;
        this.draftKind = "upgrade";
        this.offerOptions = options;
        this.sendOffer();
        this.publishState();
        this.publishExtraShop();
    }

    private OnPick(id: string): void {
        if (!this.offering || this.gameOver) return;
        if (this.draftKind === "upgrade") {
            this.onSupplyConfirm(id, "");
            return;
        }

        let offered = false;
        for (const oid of this.offeredIds) {
            if (oid === id) {
                offered = true;
                break;
            }
        }
        if (!offered) return;

        if (this.draftKind === "difficulty") {
            const diff = findDifficulty(id.substring("difficulty_".length));
            if (!diff) return;
            this.difficulty = diff;
            this.offering = false;
            this.offeredIds = [];
            this.offerOptions = [];
            this.draftKind = "none";
            print(`[roguelike] difficulty=${diff.id}`);
            this.toast(`本局难度：${diff.name}`);
            this.publishState();
            // Next step: choose a hero (狙击手 / 剑圣).
            this.offerHeroDraft();
            return;
        }

        if (this.draftKind === "hero") {
            const hdef = findHero(id.substring("hero_".length));
            if (!hdef) return;
            this.heroId = hdef.id;
            this.offering = false;
            this.offeredIds = [];
            this.offerOptions = [];
            this.draftKind = "none";
            const curUnit = this.hero && !this.hero.IsNull() ? this.hero.GetUnitName() : "";
            if (curUnit !== hdef.heroName) {
                this.switchHeroForDraft(hdef);
            }
            print(`[roguelike] hero=${hdef.id}`);
            this.toast(`本局英雄：${hdef.name}（${hdef.role}）`);
            this.offerOpeningDraft();
            return;
        }

        if (this.draftKind === "contract") {
            const contract = findContract(id);
            if (!contract) return;
            this.runContract = contract;
            if (contract.id === "contract_bulwark" && this.hero && !this.hero.IsNull()) {
                if (this.hero.FindModifierByName("modifier_rogue_contract_bulwark") === undefined) {
                    this.hero.AddNewModifier(this.hero, undefined, "modifier_rogue_contract_bulwark", {});
                }
                this.hero.CalculateStatBonus(true);
                this.hero.SetHealth(this.hero.GetMaxHealth());
            }
            print(`[roguelike] contract=${contract.id}`);
            this.toast(`本局契约：${contract.name}`);
            this.openingPending = false;
            this.finishOffer();
            this.publishState();
            return;
        }

        if (this.draftKind === "boss") {
            this.applyBossReward(id);
            // Keep the SAME overlay open and advance inside it: next boss relic
            // (final boss drops 2) → upgrade + shop supply → close. No double modal.
            this.offeredIds = [];
            this.offerOptions = [];
            this.offering = false;
            if ((this.pendingBossRewards ?? 0) > 0) {
                this.pendingBossRewards -= 1;
                this.offerBossReward();
                return;
            }
            if ((this.pendingOffers ?? 0) > 0) {
                this.pendingOffers -= 1;
                this.offerSupplyDraft(true);
                return;
            }
            this.finishOffer();
            return;
        }

        const def = findUpgrade(id);
        if (!def) return;

        const cur = this.getUpgradeLevel(id);
        if (cur >= def.maxLevel) return;

        const next = cur + 1;
        this.upgradeLevels[id] = next;
        this.applyUpgrade(def, next);
        if (this.hero) EmitSoundOn("Hero_Sniper.TakeAim.Cast", this.hero);
        if (this.draftKind === "opening") {
            this.openingPending = false;
            const style = findRunStyleByUnique(id, this.heroId);
            if (style) {
                this.runStyle = style;
                const given = this.grantStartingItem(style.startingItem);
                // Initial shelf reflects the chosen style (free, no refresh used).
                this.shopRefreshesThisWave = 0;
                this.rollShopStockNow(this.wave);
                this.toast(`流派【${style.name}】：赠送【${style.startingItemName}】${given ? "" : "（背包已满）"} · 货架偏向${style.shopTags.join("/")}`);
                print(`[roguelike] style=${style.id} item=${style.startingItem} given=${given}`);
                // Next step: choose this run's rule-changing contract.
                this.offerContractDraft();
                return;
            }
            this.finishOffer();
            return;
        }

        print(`[roguelike] picked ${id} -> Lv${next}`);
        if (next >= def.maxLevel) this.toast(`进化：${def.name} 已达 Lv${def.maxLevel}！`);
        this.finishOffer();
    }

    /**
     * Commit the selected supply card (rogue_supply_confirm from the 出发 button).
     * Skill cards either fill a free slot, upgrade an owned skill, or replace a
     * chosen slot when all 4 are full. Upgrades share the exact same card flow.
     */
    private onSupplyConfirm(rawId: string, rawReplaceId?: string): void {
        if (!this.offering || this.gameOver || this.draftKind !== "upgrade") return;
        const hero = this.hero;
        if (!hero || hero.IsNull() || !hero.IsAlive()) return;
        const id = rawId ?? "";
        let offered = false;
        for (const oid of this.offeredIds) {
            if (oid === id) { offered = true; break; }
        }
        if (!offered) return;
        let card: SupplyOfferCard | undefined = undefined;
        for (const c of this.currentSupplyCards) {
            if (c.id === id) { card = c; break; }
        }
        if (!card) return;

        if (card.kind === "skill") {
            const def = card.skillDef ?? findSkill(id);
            if (!def) return;
            const cur = ownedSkillLevel(this.ownedSkills, def.id);
            if (cur >= MAX_SKILL_LEVEL) return;
            if (cur === 0 && this.ownedSkills.length >= MAX_SKILL_SLOTS) {
                const replaceId = rawReplaceId ?? "";
                if (!replaceId || !this.ownedSkills.some(s => s.id === replaceId)) {
                    this.toast("技能槽已满：请先选择要替换的技能");
                    return;
                }
                this.ownedSkills = applySkillPick(this.ownedSkills, def.id, replaceId);
                print(`[roguelike] skill replaced ${replaceId} -> ${def.id}`);
            } else {
                this.ownedSkills = applySkillPick(this.ownedSkills, def.id);
                print(`[roguelike] skill picked ${def.id} (slots=${this.ownedSkills.length})`);
            }
            this.syncSkillsToHero(hero);
            this.publishBuild(true);
            const newLv = ownedSkillLevel(this.ownedSkills, def.id);
            if (newLv > 1) this.toast(`技能升级：${def.name} Lv${newLv - 1} → Lv${newLv}`);
            else this.toast(`获得技能：${def.name}（${def.kind === "active" ? "主动" : "被动"}）`);
        } else {
            const def = findUpgrade(id);
            if (!def) return;
            const cur = this.getUpgradeLevel(id);
            if (cur >= def.maxLevel) return;
            const next = cur + 1;
            this.upgradeLevels[id] = next;
            this.applyUpgrade(def, next);
            EmitSoundOn("Hero_Sniper.TakeAim.Cast", hero);
            print(`[roguelike] picked ${id} -> Lv${next}`);
            if (next >= def.maxLevel) this.toast(`进化：${def.name} 已达 Lv${def.maxLevel}！`);
        }
        this.finishOffer();
    }

    /** 开局流派赠送一件纯正面初始装备（直接进 0..5 物品栏）。 */
    private grantStartingItem(itemId: string): boolean {
        const hero = this.hero;
        if (!hero || hero.IsNull()) return false;
        let freeSlot = -1;
        for (let i = 0; i < SHOP_INVENTORY_SLOTS; i++) {
            if (!hero.GetItemInSlot(i)) { freeSlot = i; break; }
        }
        if (freeSlot < 0) return false;
        const item = CreateItem(itemId, undefined, hero);
        if (!item || item.IsNull()) return false;
        hero.AddItem(item);
        if (!item.IsNull()) {
            const landed = item.GetItemSlot() as unknown as number;
            if (landed >= SHOP_INVENTORY_SLOTS) {
                hero.RemoveItem(item);
                return false;
            }
        }
        return true;
    }

    /** Close the current draft, tell the HUD, then show the next queued one. */
    private finishOffer(): void {
        this.offering = false;
        this.offeredIds = [];
        this.offerOptions = [];
        this.currentSupplyCards = [];
        this.draftKind = "none";
        const player = PlayerResource.GetPlayer(PLAYER_ID);
        if (player) CustomGameEventManager.Send_ServerToPlayer(player, "rogue_offer_clear", {});
        // Queued drafts are shown now (nothing gets overwritten/lost).
        this.pumpNext();
        this.publishState();
    }

    /** Boss-kill loot: a 3-choice draft of strong rewards. */
    private offerBossReward(): void {
        if (this.gameOver) return;
        const hero = this.hero;
        if (!hero) return;

        const pool: BossRewardDef[] = [];
        for (const r of BOSS_REWARDS) {
            if (r.id === "reward_life" && this.lives >= MAX_LIVES) continue;
            pool.push(r);
        }
        for (let i = pool.length - 1; i > 0; i--) {
            const j = this.rng.int(0, i);
            const tmp = pool[i];
            pool[i] = pool[j];
            pool[j] = tmp;
        }
        const n = Math.min(3, pool.length);
        const options: RogueOfferOption[] = [];
        const offered: string[] = [];
        for (let i = 0; i < n; i++) {
            const r = pool[i];
            options.push({
                id: r.id,
                name: r.name,
                desc: r.desc,
                level: 0,
                maxLevel: 1,
                rarity: 2,
                evolves: false,
                icon: r.icon,
                tags: ["Boss 遗物"],
            });
            offered.push(r.id);
        }
        this.offeredIds = offered;
        this.offering = true;
        this.draftKind = "boss";
        this.offerOptions = options;
        this.sendOffer();
        this.publishState();
    }

    /** 重抽：本局前 N 次免费，之后每次 100 金。只在普通的升级/Boss 遗物草稿可用。 */
    private OnReroll(): void {
        if (!this.offering || this.gameOver) return;
        if (this.draftKind !== "upgrade" && this.draftKind !== "boss") return;
        const hero = this.hero;
        if (!hero || hero.IsNull() || !hero.IsAlive()) return;
        const cost = this.getRerollCost();
        if (cost > 0) {
            if (hero.GetGold() < cost) {
                this.toast(`金币不足：重抽需要 ${cost} 金币`);
                return;
            }
            hero.SetGold(hero.GetGold() - cost, false);
        }
        this.rerollsUsed += 1;
        print(`[roguelike] reroll cost=${cost} used=${this.rerollsUsed}`);
        if (this.draftKind === "boss") this.offerBossReward();
        else this.offerSupplyDraft(false);
    }

    /** HUD finished subscribing: re-send current state/offer (replaces the 2s polling). */
    private onClientReady(): void {
        this.publishState();
        this.publishBuild(true);
        this.publishExtraShop();
        if (this.offering && this.offerOptions.length > 0) this.sendOffer();
        const player = PlayerResource.GetPlayer(PLAYER_ID);
        if (!player) return;
        const codex = buildCodex();
        for (const def of SKILLS) {
            const tags: string[] = [];
            if (def.hero === this.heroId) tags.push("本命");
            tags.push(def.kind === "active" ? "主动" : "被动");
            for (const t of def.tags) {
                if (tags.indexOf(t) < 0) tags.push(t);
            }
            codex.push({
                id: def.id,
                name: def.name,
                desc: def.desc,
                icon: def.icon,
                rarity: def.rarity,
                tags,
                maxLevel: MAX_SKILL_LEVEL,
            });
        }
        CustomGameEventManager.Send_ServerToPlayer(player, "rogue_codex", {
            count: codex.length,
            entries: codex,
        });
    }

    private addRelic(hero: CDOTA_BaseNPC_Hero, modifierName: string): void {
        this.relicStacks[modifierName] = (this.relicStacks[modifierName] ?? 0) + 1;
        const existing = hero.FindModifierByName(modifierName);
        if (existing) {
            existing.SetStackCount(existing.GetStackCount() + 1);
        } else {
            const modifier = hero.AddNewModifier(hero, undefined, modifierName, {});
            if (modifier !== undefined) modifier.SetStackCount(1);
        }
        // Force the native attribute / combat panel to refresh after the stack change.
        hero.CalculateStatBonus(true);
    }

    /**
     * Native RespawnHero purges ALL Lua modifiers. Re-attach the hero base
     * buff, run contract, every picked upgrade and boss relic at their
     * recorded levels — otherwise losing one life silently deleted the build.
     */
    private reapplyPermanentModifiers(hero: CDOTA_BaseNPC_Hero): void {
        const hdef = findHero(this.heroId) ?? defaultHero();
        if (hero.FindModifierByName(hdef.baseModifier) === undefined) {
            hero.AddNewModifier(hero, undefined, hdef.baseModifier, {});
        }
        if (this.runContract && this.runContract.id === "contract_bulwark"
            && hero.FindModifierByName("modifier_rogue_contract_bulwark") === undefined) {
            hero.AddNewModifier(hero, undefined, "modifier_rogue_contract_bulwark", {});
        }
        for (const id of Object.keys(this.upgradeLevels)) {
            const lv = this.upgradeLevels[id];
            if (!lv || lv <= 0) continue;
            const def = findUpgrade(id);
            if (def) this.applyUpgrade(def, lv);
        }
        for (const mod of Object.keys(this.relicStacks)) {
            const n = this.relicStacks[mod];
            if (!n || n <= 0) continue;
            hero.RemoveModifierByName(mod);
            const m = hero.AddNewModifier(hero, undefined, mod, {});
            if (m !== undefined) m.SetStackCount(n);
        }
        // Re-applying modifiers only re-applies cached bonuses after a forced recalc.
        hero.CalculateStatBonus(true);
    }

    private applyBossReward(id: string): void {
        const hero = this.hero;
        if (!hero) return;
        if (id === "reward_relic_atk") this.addRelic(hero, "modifier_rogue_relic_attack");
        else if (id === "reward_relic_as") this.addRelic(hero, "modifier_rogue_relic_attackspeed");
        else if (id === "reward_relic_hp") {
            this.addRelic(hero, "modifier_rogue_relic_health");
            hero.SetHealth(hero.GetMaxHealth());
        } else if (id === "reward_relic_regen") this.addRelic(hero, "modifier_rogue_relic_regen");
        else if (id === "reward_relic_armor") this.addRelic(hero, "modifier_rogue_relic_armor");
        else if (id === "reward_scroll") {
            const candidates: UpgradeDef[] = [];
            for (const def of UPGRADES) {
                const lv = this.getUpgradeLevel(def.id);
                if (lv > 0 && lv < def.maxLevel) candidates.push(def);
            }
            if (candidates.length > 0) {
                const pick = candidates[RandomInt(0, candidates.length - 1)];
                const next = this.getUpgradeLevel(pick.id) + 1;
                this.upgradeLevels[pick.id] = next;
                this.applyUpgrade(pick, next);
                print(`[roguelike] reward scroll -> ${pick.id} Lv${next}`);
                this.toast(`秘典卷轴：${pick.name} Lv${next - 1} → Lv${next}`);
            } else {
                hero.SetGold(hero.GetGold() + 300, false);
                this.toast("秘典卷轴：已没有可升级的强化，+300 金币");
            }
        } else if (id === "reward_life") this.lives = Math.min(MAX_LIVES, this.lives + 1);
        else if (id === "reward_gold") hero.SetGold(hero.GetGold() + 500, false);
        if (id.indexOf("reward_relic_") === 0) {
            const rw = BOSS_REWARDS.find(x => x.id === id);
            this.toast(`获得遗物：${rw ? rw.name : id} · ${RELIC_EFFECTS[id] ?? ""}`);
        }
        print(`[roguelike] boss reward ${id}`);
        this.publishState();
    }

    /** 给玩家弹一条 HUD 横幅提示。 */
    private toast(text: string): void {
        const player = PlayerResource.GetPlayer(PLAYER_ID);
        if (player) CustomGameEventManager.Send_ServerToPlayer(player, "rogue_toast", { text });
    }

    private applyUpgrade(def: UpgradeDef, level: number): void {
        const hero = this.hero;
        if (!hero) return;

        // 每次升级都先移除再重挂：之前“已有 modifier 上 SetStackCount”在玩家的游廊局里
        // 似乎没有刷新到面板数值（迅捷 Lv1→Lv2 攻速没变），重挂可以强制引擎重算属性。
        if (hero.FindModifierByName(def.modifier)) hero.RemoveModifierByName(def.modifier);
        const modifier = hero.AddNewModifier(hero, undefined, def.modifier, {});
        if (modifier !== undefined) modifier.SetStackCount(level);

        // 满级「破上限」用独立的标记 modifier（不再塞进主加成的 modifier 里）。
        if (def.id === "attackspeed" || def.id === "movespeed") {
            const capName = def.id === "attackspeed" ? "modifier_rogue_as_uncap" : "modifier_rogue_ms_uncap";
            if (level >= 5 && !hero.FindModifierByName(capName)) {
                hero.AddNewModifier(hero, undefined, capName, {});
            }
        }
        // Modifiers are added with a clamped Lv1 stack, then SetStackCount(level)
        // raises them. Without an explicit recalculation the native panel can keep
        // showing Lv1 (or stale) stats — force every panel-visible bonus to refresh.
        hero.CalculateStatBonus(true);
    }

    // ------------------------------------------------------------------
    // Game over / restart
    // ------------------------------------------------------------------

    private onHeroDeath(): void {
        if (this.gameOver) return;
        if (this.lives > 1) {
            // "三条命": spend one life, revive 2s later at the center.
            this.lives -= 1;
            this.respawnPending = true;
            print(`[roguelike] hero died - lives left ${this.lives}`);
            this.publishState();
            Timers.CreateTimer(2.0, () => this.reviveHero());
            return;
        }
        this.lives = 0;
        this.gameOver = true;
        this.offering = false;
        this.offeredIds = [];
        this.draftKind = "none";
        this.openingPending = false;
        this.pendingOffers = 0;
        this.pendingBossRewards = 0;
        this.respawnPending = false;
        this.clearEnemiesNoReward();

        const player = PlayerResource.GetPlayer(PLAYER_ID);
        if (player) CustomGameEventManager.Send_ServerToPlayer(player, "rogue_offer_clear", {});
        print("[roguelike] game over");
        this.publishState();
    }

    private reviveHero(): void {
        if (this.gameOver) return;
        this.respawnPending = false;
        const hero = this.hero;
        if (!hero || hero.IsNull()) return;

        hero.RespawnHero(false, false);
        FindClearSpaceForUnit(hero, this.center, true);
        this.reapplyPermanentModifiers(hero);
        this.syncSkillsToHero(hero);
        if (this.heroId === "phantom_assassin") this.applyPaArcanaLook(hero, true, true);
        hero.SetHealth(hero.GetMaxHealth());
        hero.SetMana(hero.GetMaxMana());

        // Breathing room: clear nearby enemies (the hero is credited for the kills).
        const near = FindUnitsInRadius(
            hero.GetTeamNumber(),
            hero.GetAbsOrigin(),
            undefined,
            650,
            UnitTargetTeam.ENEMY,
            UnitTargetType.BASIC | UnitTargetType.HERO,
            UnitTargetFlags.NONE,
            FindOrder.ANY,
            false,
        );
        for (const enemy of near) {
            if (enemy && !enemy.IsNull() && enemy.IsAlive()) {
                ApplyDamage({
                    victim: enemy,
                    attacker: hero,
                    damage: enemy.GetMaxHealth() * 2 + 100,
                    damage_type: DamageTypes.PURE,
                });
            }
        }
        print("[roguelike] revived");
        this.publishState();
    }

    private OnRestart(): void {
        if (!this.started) return;

        this.clearEnemiesNoReward();
        this.offering = false;
        this.offeredIds = [];
        this.openingPending = false;
        this.pendingOffers = 0;
        this.pendingBossRewards = 0;
        this.draftKind = "none";
        this.lives = START_LIVES;
        this.respawnPending = false;
        this.bossName = "";
        this.bossSkillElapsed = 0;
        this.hazardElapsed = 0;
        this.hazardDelay = 0;
        this.hazardPos = undefined;
        this.potionBought = {};
        this.upgradeLevels = {};
        this.ownedSkills = [];
        this.skillDrought = 0;
        this.currentSupplyCards = [];
        this.kills = 0;
        this.wave = 1;
        this.waveSpawned = 0;
        this.waveQuota = 0;
        this.heroElitesPending = 0;
        this.wavePlan = undefined;
        this.waveClock = 0;
        this.nextBatch = 0;
        this.batchSpawned = 0;
        this.runTime = 0;
        this.gameOver = false;
        this.lastPublishSecond = -1;
        this.pendingPopups = [];
        this.runOmen = undefined;
        this.buildSig = "";
        this.rerollsUsed = 0;
        this.runSeed = Math.floor((GetSystemTimeMS() + Math.random() * 1000000) % 2000000000) + 1;
        this.rng = new Rng(this.runSeed);
        this.runStyle = undefined;
        this.difficulty = defaultDifficulty();
        this.shopStock = [];
        this.shopRefreshesThisWave = 0;
        this.heroId = defaultHero().id;
        this.runContract = undefined;
        this.relicStacks = {};
        this.dashReadyAt = 0;

        this.clearPaArcanaLook();
        const oldHero = this.hero;
        if (oldHero && !oldHero.IsNull()) {
            this.removeAllItems(oldHero);
        }

        // A fresh native hero for the new run: level 1 again, native XP and
        // ability levels reset (the old hero kept levelling forever otherwise).
        const hero = PlayerResource.ReplaceHeroWith(PLAYER_ID, HERO_NAME, 0, 0);
        if (hero !== undefined && hero !== null) {
            if (oldHero && !oldHero.IsNull()) oldHero.RemoveSelf();
            this.hero = hero;
            if (hero.FindAbilityByName("ability_rogue_bolt") === undefined) hero.AddAbility("ability_rogue_bolt");
            FindClearSpaceForUnit(hero, this.center, true);
            if (hero.FindModifierByName("modifier_rogue_base") === undefined) {
                hero.AddNewModifier(hero, undefined, "modifier_rogue_base", {});
            }
            hero.CalculateStatBonus(true);
            hero.SetHealth(hero.GetMaxHealth());
            hero.SetGold(0, false);
            this.resetHeroAbilities(hero);
        }

        this.removeNativeShop();
        this.rollRunOmen();
        this.prepareWavePlan();
        this.rollShopStockNow(1);
        this.openingPending = true;
        this.offerDifficultyDraft();
        print(`[roguelike] run restarted seed=${this.runSeed}`);
        this.publishState();
    }

    /**
     * The native Dota shop is gone: every purchase is handled by the HUD 装备库
     * (which now also sells the full basic item catalog). Remove the map shopkeeper
     * and any shop trigger so F4 cannot open/use a second, conflicting shop.
     */
    private removeNativeShop(): void {
        for (const trigger of Entities.FindAllByClassname("trigger_shop")) {
            trigger.RemoveSelf();
        }
        for (const shop of Entities.FindAllByClassname("ent_dota_shop")) {
            shop.RemoveSelf();
        }
    }

    /**
     * Random-skill run: strip EVERY native hero ability (and talent/skill points)
     * and rebuild the bar from the acquired random skills, in slot order.
     * `ability_rogue_bolt` stays as a hidden projectile helper for passive procs.
     */
    private resetHeroAbilities(hero: CDOTA_BaseNPC_Hero): void {
        this.syncSkillsToHero(hero);
    }

    private syncSkillsToHero(hero: CDOTA_BaseNPC_Hero): void {
        if (!hero || hero.IsNull()) return;

        const allowed: Record<string, boolean> = {};
        for (const s of this.ownedSkills) {
            const def = findSkill(s.id);
            if (def) allowed[def.abilityName] = true;
        }

        // Rebuild the whole ability bar so owned skills land in slots 0..3
        // (hotkeys Q / W / E / R) and nothing native remains visible.
        const names: string[] = [];
        const count = hero.GetAbilityCount();
        for (let i = 0; i < count; i++) {
            const ab = hero.GetAbilityByIndex(i);
            if (!ab) continue;
            names.push(ab.GetAbilityName());
        }
        for (const name of names) {
            hero.RemoveAbility(name);
        }

        // Engine-refused leftovers (some innate/talent abilities): hide + zero them.
        const count2 = hero.GetAbilityCount();
        for (let i = 0; i < count2; i++) {
            const ab = hero.GetAbilityByIndex(i);
            if (!ab) continue;
            const name = ab.GetAbilityName();
            if (name === "ability_rogue_bolt") {
                ab.SetHidden(true);
                continue;
            }
            if (!allowed[name]) {
                ab.SetLevel(0);
                ab.SetHidden(true);
            }
        }

        for (const s of this.ownedSkills) {
            const def = findSkill(s.id);
            if (!def) continue;
            let ab = hero.FindAbilityByName(def.abilityName);
            if (!ab) ab = hero.AddAbility(def.abilityName);
            if (!ab) continue;
            ab.SetHidden(false);
            const lv = Math.max(1, Math.min(MAX_SKILL_LEVEL, s.level));
            ab.SetLevel(lv);
            ab.EndCooldown();
        }

        // Hidden projectile helper goes LAST so it never steals a hotkey slot.
        let bolt = hero.FindAbilityByName("ability_rogue_bolt");
        if (bolt === undefined) bolt = hero.AddAbility("ability_rogue_bolt");
        if (bolt !== undefined) bolt.SetHidden(true);

        hero.SetAbilityPoints(0);
        hero.SetMana(hero.GetMaxMana());
        hero.CalculateStatBonus(true);
    }

    /** Removes every item the hero carries (used by OnRestart to reset a run). */
    private removeAllItems(hero: CDOTA_BaseNPC_Hero): void {
        // Slots 0-5 are the main inventory, 6-8 the backpack.
        for (let slot = 0; slot < 9; slot++) {
            const item = hero.GetItemInSlot(slot);
            if (item && !item.IsNull()) {
                hero.RemoveItem(item);
            }
        }
    }

    private buildOwned(): RogueHudUpgrade[] {
        const owned: RogueHudUpgrade[] = [];
        const levels = this.upgradeLevels ?? {};
        const heroRef = this.hero;
        // Random skills first, so the build panel mirrors the skill bar order.
        for (const s of this.ownedSkills) {
            const def = findSkill(s.id);
            if (!def) continue;
            const tags: string[] = [];
            if (def.hero === this.heroId) tags.push("本命");
            tags.push(def.kind === "active" ? "主动" : "被动");
            owned.push({
                id: def.id,
                name: def.name,
                level: s.level,
                rarity: def.rarity,
                desc: def.desc,
                icon: def.icon,
                effect: "技能 · " + (def.kind === "active" ? "主动" : "被动"),
                tags,
            });
        }
        for (const def of UPGRADES) {
            const lv = levels[def.id] ?? 0;
            if (lv > 0) {
                let eff = upgradeEffectText(def.id, lv);
                let quest: RogueHudQuest | undefined = undefined;
                if (def.id === "hunter_quest") {
                    const qm = heroRef ? heroRef.FindModifierByName(def.modifier) as unknown as {
                        GetQuestProgress?: () => number;
                        GetQuestTarget?: () => number;
                        IsQuestComplete?: () => boolean;
                    } | undefined : undefined;
                    if (qm && qm.GetQuestProgress && qm.GetQuestTarget) {
                        const progress = qm.GetQuestProgress();
                        const target = qm.GetQuestTarget();
                        const done = qm.IsQuestComplete !== undefined && qm.IsQuestComplete();
                        quest = { progress, target, done: done ? 1 : 0 };
                        eff += " · " + progress + "/" + target + (done ? " ✓" : "");
                    }
                }
                owned.push({
                    id: def.id,
                    name: def.name,
                    level: lv,
                    rarity: def.rarity,
                    desc: upgradeDesc(def.id, lv),
                    icon: def.icon,
                    effect: eff,
                    tags: def.tags,
                    quest,
                });
            }
        }
        // Boss 遗物也列进「已选强化」面板（之前拿了黑龙鳞甲之类完全看不到）。
        if (heroRef) {
            for (const rid of Object.keys(RELIC_MODIFIERS)) {
                const m = heroRef.FindModifierByName(RELIC_MODIFIERS[rid]);
                if (m && m.GetStackCount() > 0) {
                    const r = BOSS_REWARDS.find(x => x.id === rid);
                    if (r) {
                        owned.push({
                            id: r.id,
                            name: r.name,
                            level: m.GetStackCount(),
                            rarity: 2,
                            desc: r.desc,
                            icon: r.icon,
                            effect: RELIC_EFFECTS[rid],
                            tags: ["Boss 遗物"],
                        });
                    }
                }
            }
        }
        return owned;
    }

    /** Build list lives in its own net table payload; only sent when it changes. */
    private publishBuild(force: boolean): void {
        const owned = this.buildOwned();
        let sig = "";
        for (const u of owned) {
            sig += u.id + ":" + u.level + ":" + (u.effect ?? "") + ":"
                + (u.quest ? u.quest.progress + "/" + u.quest.target + "/" + u.quest.done : "") + ";";
        }
        if (!force && sig === this.buildSig) return;
        this.buildSig = sig;
        const payload: RogueHudBuild = { signature: sig, upgrades: owned };
        CustomNetTables.SetTableValue("rogue_hud", "build", payload);
    }

    private publishState(): void {
        const heroRef = this.hero;
        this.publishBuild(false);
        const state: RogueHudState = {
            wave: this.wave,
            kills: this.kills,
            heroLevel: this.hero ? this.hero.GetLevel() : 1,
            alive: this.enemies.length,
            boss: this.bossActive ? 1 : 0,
            bossName: this.bossName,
            lives: this.lives,
            atkSpd: heroRef ? Math.round(heroRef.GetAttackSpeed(false) * 100) : 0,
            moveSpd: heroRef ? Math.round(heroRef.GetMoveSpeedModifier(heroRef.GetBaseMoveSpeed(), false)) : 0,
            gameOver: this.gameOver ? 1 : 0,
            time: Math.floor(this.runTime),
            gold: heroRef ? heroRef.GetGold() : 0,
            omenName: this.runOmen ? this.runOmen.name : "",
            omenDesc: this.runOmen ? this.runOmen.desc : "",
            difficultyName: this.difficulty.name,
            contractName: this.runContract ? this.runContract.name : "",
            contractDesc: this.runContract ? this.runContract.desc : "",
            dashCd: Math.max(0, Math.ceil(this.dashReadyAt - this.runTime)),
        };
        CustomNetTables.SetTableValue("rogue_hud", "state", state);
    }

    // Called after script_reload
    public Reload(): void {
        print("[roguelike] script reloaded");
        if (this.hero) {
            this.syncSkillsToHero(this.hero);
            // keep the current modifier levels in sync after code changes
            for (const def of UPGRADES) {
                const lvl = this.getUpgradeLevel(def.id);
                const existing = this.hero.FindModifierByName(def.modifier);
                if (existing) existing.SetStackCount(lvl);
            }
        }
        if (this.offering && this.draftKind === "upgrade") {
            // Rebuild the supply options against the reloaded skill definitions.
            this.offerSupplyDraft(false);
        }
        this.publishBuild(true);
        this.publishState();
        this.publishExtraShop();
    }
}
