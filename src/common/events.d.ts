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
    /** 本局环境词条 (one rolled at run start). */
    omenName: string;
    omenDesc: string;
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
}

interface RogueOfferEvent {
    count: number;
    options: RogueOfferOption[];
    /** 0 when this draft's reroll is free. */
    rerollCost: number;
    canReroll: number;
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
