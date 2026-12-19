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
    rogue_restart: RogueRestartEvent;
    rogue_shop_toggle: RogueShopToggleEvent;
    rogue_buy: RogueBuyEvent;
    rogue_shop_update: RogueShopUpdateEvent;
}

// Custom net tables
interface CustomNetTableDeclarations {
    rogue_hud: RogueHudTables;
}

interface RogueHudTables {
    state: RogueHudState;
}

interface RogueHudState {
    /** Current wave number. */
    wave: number;
    /** Enemies killed this run. */
    kills: number;
    /** Rogue level (not the native Dota hero level). */
    level: number;
    /** XP collected toward the next level. */
    xp: number;
    /** XP needed to reach the next level. */
    xpNeed: number;
    /** Living enemies. */
    alive: number;
    /** 1 while a boss is alive. */
    boss: number;
    /** 1 after the player died (game-over screen). */
    gameOver: number;
    /** Seconds survived this run. */
    time: number;
    /** Shop gold collected this run. */
    gold: number;
    /** 1 while the shop overlay is open (the arena is paused). */
    shopOpen: number;
}

interface RogueOfferOption {
    id: string;
    name: string;
    desc: string;
    /** Current level BEFORE picking this upgrade. */
    level: number;
    maxLevel: number;
    /** 0 = common, 1 = rare, 2 = epic (drives card colour). */
    rarity: number;
    /** True when this pick reaches max level and evolves the upgrade. */
    evolves: boolean;
}

interface RogueOfferEvent {
    count: number;
    options: RogueOfferOption[];
}

interface RogueOfferClearEvent {}

interface RoguePickEvent {
    id: string;
}

interface RogueRestartEvent {}

interface RogueShopToggleEvent {}

interface RogueBuyEvent {
    id: string;
}

/** One purchasable equipment entry, sent inside rogue_shop_update. */
interface RogueShopItem {
    id: string;
    name: string;
    desc: string;
    price: number;
    /** File name under panorama/images/items/<icon>.png */
    icon: string;
    /** 1 when already owned this run. */
    owned: number;
}

interface RogueShopUpdateEvent {
    /** 1 = shop overlay open, 0 = closed. */
    open: number;
    gold: number;
    /** Number of equipment slots. */
    capacity: number;
    items: RogueShopItem[];
}
