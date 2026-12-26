/**
 * Types for data exchanged between the UI (Panorama) and the server (VScripts).
 *
 * The engine changes types slightly across the wire:
 *   - booleans arrive as 0 | 1
 *   - arrays arrive as objects keyed 1..N (see toArray() in src/panorama/hud.ts)
 */

// Server -> client / client -> server custom events
interface CustomGameEventDeclarations {
    rogue_offer: RogueOfferEvent;
    rogue_offer_clear: RogueOfferClearEvent;
    rogue_pick: RoguePickEvent;
    /** 战后补给弹窗点「出发」：提交选中的强化/技能（可附带要替换的技能 id） */
    rogue_supply_confirm: RogueSupplyConfirmEvent;
    rogue_restart: RogueRestartEvent;
    /** server -> HUD：短提示（横幅） */
    rogue_toast: RogueToastEvent;
    /** HUD 的重抽按钮 -> server */
    rogue_reroll: RogueRerollEvent;
    /** HUD 完成订阅后 -> server：请把当前 offer / 状态补发一遍（不再用 2 秒轮询） */
    rogue_client_ready: RogueClientReadyEvent;
    /** server -> HUD：伤害飘字 */
    rogue_popup: RoguePopupEvent;
    /** server -> HUD：全部强化图鉴 */
    rogue_codex: RogueCodexEvent;
    /** HUD 装备库面板 -> server：购买当前货架的一件装备 */
    rogue_extra_buy: RogueExtraBuyEvent;
    /** HUD 已装备栏 -> server：回收一件装备（全额返还金币） */
    rogue_extra_sell: RogueExtraSellEvent;
    /** HUD 装备库面板 -> server：花金币刷新本波货架 */
    rogue_shop_refresh: RogueShopRefreshEvent;
    /** server -> HUD 装备库面板：购买 / 刷新结果提示 */
    rogue_extra_result: RogueExtraResultEvent;
        /** HUD 闪避按钮 -> server：位移 + 短暂减伤 */
    rogue_dash: RogueDashEvent;
}

interface RogueDashEvent {}


interface RogueExtraBuyEvent {
    id: string;
}

interface RogueExtraSellEvent {
    slot: number;
}

interface RogueShopRefreshEvent {}

interface RogueExtraResultEvent {
    ok: number;
    text: string;
}

// Custom net tables
interface CustomNetTableDeclarations {
    rogue_hud: RogueHudTables;
}

interface RogueHudTables {
    /** Small, changes every second (time) — no upgrade arrays here. */
    state: RogueHudState;
    /** Big payload, only re-published when the build actually changes. */
    build: RogueHudBuild;
    /** 统一装备库目录（静态，客户端 ready 时发送一次）。 */
    extrashop: RogueExtraShopTable;
}

interface RogueExtraShopItem {
    id: string;
    cost: number;
    /** "basic" | "neutral" | "event" | "custom" */
    cat: string;
    /** panorama/images/items/<icon>_png.vtex */
    icon: string;
}

/** One card on the current wave's randomized shelf. */
interface RogueShopStockItem extends RogueExtraShopItem {
    tier: number;
    tags: string[];
    /** 1 = already bought this wave. */
    sold: number;
    /** 1 = 神话进阶合成卡（消耗组件 + 金币合成，占 1 格）. */
    recipe?: number;
    /** 配方组件展示文本，例如「散夜对剑 + 慧光」. */
    needText?: string;
}

/** An item currently in slots 0..8, shown in the shelf panel with a sell button. */
interface RogueShopOwnedItem {
    slot: number;
    id: string;
    cost: number;
}

interface RogueExtraShopTable {
    /** Current shelf size (always 6 in normal play). */
    count: number;
    /** Full catalog, shown only in the read-only 图鉴 tabs. */
    items: RogueExtraShopItem[];
    /** Current wave's randomized 6-slot shelf. */
    stock: RogueShopStockItem[];
    /** Items the hero owns right now (click to sell at full price). */
    owned: RogueShopOwnedItem[];
    /** Manual refresh price (50 gold). */
    refreshCost: number;
    /** Manual refreshes left this wave (max 2). */
    refreshesLeft: number;
}

interface RogueHudState {
    wave: number;
    kills: number;
    /** Native Dota hero level (shown only on the game-over screen). */
    heroLevel: number;
    alive: number;
    boss: number;
    bossName: string;
    lives: number;
    atkSpd: number;
    moveSpd: number;
    gameOver: number;
    time: number;
    /** Native Dota gold (hero:GetGold) — the only currency. */
    gold: number;
    /** 本局环境词条 (one rolled at run start). */
    omenName: string;
    omenDesc: string;
    /** 本局难度名称（普通/困难/噩梦）。 */
    difficultyName: string;
    /** 本局契约名称/说明（纯正面规则改变）。 */
    contractName: string;
    contractDesc: string;
    /** 闪避冷却剩余秒数（0 = 可用）。 */
    dashCd: number;
}

interface RogueHudBuild {
    signature: string;
    upgrades: RogueHudUpgrade[];
}

interface RogueHudQuest {
    progress: number;
    target: number;
    /** 1 when complete. */
    done: number;
}

interface RogueHudUpgrade {
    id: string;
    name: string;
    level: number;
    rarity: number;
    desc: string;
    effect?: string;
    icon: string;
    tags?: string[];
    quest?: RogueHudQuest;
}

interface RogueOfferOption {
    id: string;
    name: string;
    desc: string;
    /** Current level BEFORE picking this upgrade. */
    level: number;
    maxLevel: number;
    rarity: number;
    evolves: boolean;
    icon: string;
    tags: string[];
    /** 1 when this card is a random hero skill (active or passive). */
    isSkill?: number;
    /** 1 when a new skill card would replace one of 4 full slots. */
    needsReplace?: number;
}

interface RogueSkillSlot {
    id: string;
    name: string;
    level: number;
    maxLevel: number;
    icon: string;
    kind: string;
    desc: string;
}

interface RogueOfferEvent {
    count: number;
    options: RogueOfferOption[];
    /** 0 when this draft's reroll is free. */
    rerollCost: number;
    canReroll: number;
    /** 1 for the post-wave supply draft (upgrade cards + shop shelf in one modal). */
    supply?: number;
    /** Current 4 skill slots (only sent for the supply draft; drives replace chooser). */
    ownedSkills?: RogueSkillSlot[];
}

interface RogueSupplyConfirmEvent {
    id: string;
    replaceId?: string;
}

interface RogueOfferClearEvent {}

interface RoguePickEvent {
    id: string;
}

interface RogueRestartEvent {}

interface RogueRerollEvent {}

interface RogueClientReadyEvent {}

interface RogueToastEvent {
    text: string;
}

interface RoguePopupEvent {
    x: number;
    y: number;
    z: number;
    amount: number;
    crit: number;
}

interface RogueCodexEntry {
    id: string;
    name: string;
    desc: string;
    icon: string;
    rarity: number;
    tags: string[];
    maxLevel: number;
}

interface RogueCodexEvent {
    count: number;
    entries: RogueCodexEntry[];
}
