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
    /** HUD 的属性药水按钮 → server. */
    rogue_buy_potion: RogueBuyPotionEvent;
    /** server → HUD：短提示（横幅），例如秘典卷轴升了哪个强化。 */
    rogue_toast: RogueToastEvent;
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
    /** Native Dota hero level (shown only on the game-over screen). */
    heroLevel: number;
    /** Upgrades picked this run (for the "已选强化" list on the left side). */
    upgrades: RogueHudUpgrade[];
    /** Living enemies. */
    alive: number;
    /** 1 while a boss is alive. */
    boss: number;
    /** Display name of the living hero boss ("" when none). */
    bossName: string;
    /** "三条命": lives left (death takes one, at 0 the run ends). */
    lives: number;
    /** 属性药水当前价格（随购买次数递增: 200 + 25 × 已购次数）。 */
    potionStr: number;
    potionAgi: number;
    potionInt: number;
    /** server 实测：攻击速度(100+IAS) 与 移动速度（含 Lua modifier 加成）。 */
    atkSpd: number;
    moveSpd: number;
    /** 1 after the player died (game-over screen). */
    gameOver: number;
    /** Seconds survived this run. */
    time: number;
}

interface RogueHudUpgrade {
    id: string;
    name: string;
    level: number;
    rarity: number;
    /** Tooltip text (hovering the "已选强化" row). */
    desc: string;
    /** Short current-effect text shown right in the list (e.g. "攻速 +60"). */
    effect?: string;
    /** Panorama icon path (s2r://…). */
    icon: string;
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
    /** Panorama icon path (s2r://…). */
    icon: string;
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

interface RogueBuyPotionEvent {
    /** "str" | "agi" | "int" */
    stat: string;
}

interface RogueToastEvent {
    text: string;
}
