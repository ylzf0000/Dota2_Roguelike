import { reloadable } from "./lib/tstl-utils";
import { UPGRADES, UpgradeDef, findUpgrade } from "./roguelike/upgrades";
import { SHOP_CAPACITY, SHOP_ITEMS, findShopItem } from "./roguelike/shop";
// Side-effect import: registers every modifier with LinkLuaModifier.
import "./modifiers/rogue_modifiers";

declare global {
    interface CDOTAGameRules {
        Addon: GameMode;
    }
}

// Sniper key; its cosmetics are attached in game/scripts/npc/npc_heroes_custom.txt
// (custom games can only override existing heroes, not add new hero keys).
const HERO_NAME = "npc_dota_hero_sniper";
const PLAYER_ID: PlayerID = 0;
const TICK = 0.25;
const WAVE_DURATION = 15;
const SPAWN_INTERVAL = 2;
const SPAWN_GRACE = 3;
const BOSS_EVERY = 5;
const MAX_ALIVE = 45;
const ARENA_HALF = 5000;

interface EnemyInfo {
    unit: CDOTA_BaseNPC;
    xp: number;
    gold: number;
    boss: boolean;
}

@reloadable
export class GameMode {
    private hero?: CDOTA_BaseNPC_Hero;
    private center = Vector(0, 0, 0);
    private enemies: EnemyInfo[] = [];
    private wave = 1;
    private waveElapsed = 0;
    private spawnElapsed = 0;
    private runTime = 0;
    private kills = 0;
    private level = 1;
    private xp = 0;
    private gameOver = false;
    private started = false;
    private offering = false;
    private pendingOffers = 0;
    private offeredIds: string[] = [];
    private upgradeLevels: Record<string, number> = {};
    private bossActive = false;
    private lastPublishSecond = -1;
    private chaseElapsed = 0;
    private autoAttackElapsed = 0;
    private gold = 0;
    private ownedItems: Record<string, boolean> = {};
    private shopOpen = false;

    public static Precache(this: void, context: CScriptPrecacheContext) {
        PrecacheResource("particle", "particles/units/heroes/hero_zuus/zuus_arc_lightning.vpcf", context);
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

        // UI events
        CustomGameEventManager.RegisterListener("rogue_pick", (_playerId, data) => {
            this.OnPick(data.id);
        });
        CustomGameEventManager.RegisterListener("rogue_restart", () => {
            this.OnRestart();
        });
        CustomGameEventManager.RegisterListener("rogue_shop_toggle", () => {
            this.OnToggleShop();
        });
        CustomGameEventManager.RegisterListener("rogue_buy", (_playerId, data) => {
            this.OnBuy(data.id);
        });
    }

    private configure(): void {
        const mode = GameRules.GetGameModeEntity();

        // Force the roguelike hero: no hero-selection screen, no bots.
        mode.SetCustomGameForceHero(HERO_NAME);
        mode.SetFixedRespawnTime(99999);
        mode.SetUnseenFogOfWarEnabled(false);

        // We run our own XP/level system; keep the native hero at level 1 by making
        // every native level threshold unreachable.
        const xpTable: Record<number, number> = {};
        for (let i = 1; i <= 30; i++) xpTable[i] = 999999999;
        mode.SetCustomXPRequiredToReachNextLevel(xpTable);
        mode.SetUseCustomHeroLevels(true);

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
        CenterCameraOnUnit(PLAYER_ID, hero);
        this.center = hero.GetAbsOrigin();

        hero.SetAbilityPoints(0);
        hero.SetGold(0, false);
        if (hero.FindModifierByName("modifier_rogue_base") === undefined) {
            hero.AddNewModifier(hero, undefined, "modifier_rogue_base", {});
        }

        print("[roguelike] run started");
        this.publishState();

        // Main loop (the callback returning TICK reschedules the timer).
        Timers.CreateTimer(TICK, () => {
            this.onTick();
            return TICK;
        });
    }

    // ------------------------------------------------------------------
    // Main loop
    // ------------------------------------------------------------------

    private onTick(): void {
        if (!this.started || this.gameOver) return;

        const hero = this.hero;
        if (!hero || hero.IsNull() || !hero.IsAlive()) {
            this.onHeroDeath();
            return;
        }

        // While a level-up choice or the shop is open, the arena is frozen
        // (enemies stunned, spawning and wave timer paused).
        if (this.offering || this.shopOpen) return;

        this.runTime += TICK;
        this.waveElapsed += TICK;
        this.spawnElapsed += TICK;

        if (this.waveElapsed >= WAVE_DURATION) {
            this.waveElapsed -= WAVE_DURATION;
            this.wave += 1;
            this.onWaveStart();
        }

        if (this.spawnElapsed >= SPAWN_INTERVAL) {
            this.spawnElapsed -= SPAWN_INTERVAL;
            this.spawnGroup();
        }

        // Auto-attack: after the spawn teleport the engine does not reliably
        // auto-acquire targets, so drive the hero's basic attack ourselves.
        this.autoAttackElapsed = (this.autoAttackElapsed ?? 0) + TICK;
        if (this.autoAttackElapsed >= 0.3) {
            this.autoAttackElapsed = 0;
            if (!hero.IsAttacking() && !hero.IsMoving()) {
                const range = hero.Script_GetAttackRange() + 150;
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

        // Keep far-away enemies homing in on the hero (once per second is plenty).
        this.chaseElapsed = (this.chaseElapsed ?? 0) + TICK;
        if (this.chaseElapsed >= 1) {
            this.chaseElapsed = 0;
            const heroPos = hero.GetAbsOrigin();
            for (const info of this.enemies) {
                const unit = info.unit;
                if (!unit || unit.IsNull() || !unit.IsAlive()) continue;
                const up = unit.GetAbsOrigin();
                const dx = up.x - heroPos.x;
                const dy = up.y - heroPos.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist > 650) {
                    ExecuteOrderFromTable({
                        UnitIndex: unit.entindex(),
                        OrderType: UnitOrder.MOVE_TO_POSITION,
                        Position: heroPos,
                    });
                }
            }
        }

        const sec = Math.floor(this.runTime);
        if (sec !== this.lastPublishSecond) {
            this.lastPublishSecond = sec;
            this.publishState();
        }
    }

    // ------------------------------------------------------------------
    // Waves and enemies
    // ------------------------------------------------------------------

    private onWaveStart(): void {
        print(`[roguelike] wave ${this.wave}`);
        if (this.wave % BOSS_EVERY === 0) {
            this.spawnBoss();
        }
        this.publishState();
    }

    private bossUnitForWave(wave: number): string {
        const which = (wave / BOSS_EVERY) % 3;
        if (which === 1) return "npc_dota_neutral_centaur_khan";
        if (which === 2) return "npc_dota_neutral_dark_troll_warlord";
        return "npc_dota_neutral_polar_furbolg_champion";
    }

    private spawnBoss(): void {
        const unitName = this.bossUnitForWave(this.wave);
        // Boss drops a fat pile of gold so it feels worth the fight.
        this.spawnEnemy(unitName, true, 15 + this.wave, 30 + this.wave * 2);
    }

    private pickUnitType(): string {
        const r = RandomInt(1, 100);
        if (this.wave >= 6 && r <= 18) return "npc_dota_neutral_gnoll_assassin";
        if (this.wave >= 3 && r <= 58) return "npc_dota_creep_badguys_ranged";
        return "npc_dota_creep_badguys_melee";
    }

    private spawnGroup(): void {
        const hero = this.hero;
        if (!hero) return;
        if (this.waveElapsed < SPAWN_GRACE) return;
        if (this.enemies.length >= MAX_ALIVE) return;

        let count = 1 + Math.floor(this.wave / 4);
        count = Math.min(count, 6, MAX_ALIVE - this.enemies.length);

        for (let i = 0; i < count; i++) {
            const unitName = this.pickUnitType();
            let xp = 1;
            let gold = 4;
            if (unitName === "npc_dota_neutral_gnoll_assassin") {
                xp = 2;
                gold = 7;
            } else if (unitName === "npc_dota_creep_badguys_ranged") {
                gold = 5;
            }
            this.spawnEnemy(unitName, false, xp, gold);
        }
    }

    private spawnPoint(radiusMin: number, radiusMax: number): Vector {
        const hero = this.hero!;
        const origin = hero.GetAbsOrigin();
        const center = this.center;
        const angle = RandomFloat(0, 2 * Math.PI);
        const r = RandomFloat(radiusMin, radiusMax);
        let x = origin.x + Math.cos(angle) * r;
        let y = origin.y + Math.sin(angle) * r;

        // Keep spawns on the flat template map.
        x = Math.max(center.x - ARENA_HALF, Math.min(center.x + ARENA_HALF, x));
        y = Math.max(center.y - ARENA_HALF, Math.min(center.y + ARENA_HALF, y));

        return Vector(x, y, origin.z);
    }

    private spawnEnemy(unitName: string, boss: boolean, xp: number, gold: number): void {
        const hero = this.hero;
        if (!hero) return;

        const pos = this.spawnPoint(boss ? 900 : 1200, boss ? 1100 : 1600);
        const unit = CreateUnitByName(unitName, pos, true, undefined, undefined, DotaTeam.BADGUYS);
        if (!unit || unit.IsNull()) {
            print(`[roguelike] failed to spawn ${unitName}`);
            return;
        }

        unit.SetTeam(DotaTeam.BADGUYS);
        if (boss) {
            unit.SetModelScale(1.6);
        }

        const scale = unit.AddNewModifier(undefined, undefined, "modifier_rogue_creep", {});
        if (scale !== undefined) scale.SetStackCount(this.wave + (boss ? 2 : 0));

        unit.SetHealth(unit.GetMaxHealth());

        // Walk the creep toward the hero. A target order (ATTACK_TARGET) is rejected
        // while the hero is outside the team's vision, but a position order always
        // works; the unit auto-attacks the hero once it is in range.
        ExecuteOrderFromTable({
            UnitIndex: unit.entindex(),
            OrderType: UnitOrder.MOVE_TO_POSITION,
            Position: hero.GetAbsOrigin(),
        });

        this.enemies.push({ unit, xp, gold, boss });
        if (boss) this.bossActive = true;
        this.publishState();
    }

    private onEntityKilled(event: EntityKilledEvent): void {
        if (!this.started || this.gameOver) return;
        const hero = this.hero;
        if (!hero) return;

        const killed = EntIndexToHScript(event.entindex_killed) as CDOTA_BaseNPC | undefined;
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
        if (info.boss) this.bossActive = false;

        const attacker = EntIndexToHScript(event.entindex_attacker) as CDOTA_BaseNPC | undefined;
        if (attacker === hero) {
            this.kills += 1;
            this.gold += info.gold;
            if (info.boss) {
                hero.Heal(hero.GetMaxHealth() * 0.25, undefined);
            }
            this.gainXp(info.xp);
        }

        this.publishState();
    }

    private clearEnemiesNoReward(): void {
        const list = this.enemies;
        this.enemies = [];
        this.bossActive = false;
        for (const info of list) {
            const unit = info.unit;
            if (unit && !unit.IsNull()) {
                unit.RemoveModifierByName("modifier_stunned");
                unit.Kill(undefined, undefined);
            }
        }
    }

    // ------------------------------------------------------------------
    // XP / levels / upgrade offers
    // ------------------------------------------------------------------

    private xpNeeded(): number {
        return 3 + this.level * 2;
    }

    private gainXp(amount: number): void {
        this.xp += amount;
        let leveled = false;
        while (this.xp >= this.xpNeeded()) {
            this.xp -= this.xpNeeded();
            this.level += 1;
            this.pendingOffers += 1;
            leveled = true;
        }
        if (leveled) {
            const hero = this.hero;
            if (hero && hero.IsAlive()) hero.Heal(hero.GetMaxHealth() * 0.1, undefined);
            this.tryOffer();
        }
    }

    private getUpgradeLevel(id: string): number {
        return this.upgradeLevels[id] ?? 0;
    }

    private tryOffer(): void {
        if (this.gameOver || this.offering || this.shopOpen || this.pendingOffers <= 0) return;
        const hero = this.hero;
        if (!hero || !hero.IsAlive()) return;

        const pool: UpgradeDef[] = [];
        for (const def of UPGRADES) {
            if (this.getUpgradeLevel(def.id) < def.maxLevel) pool.push(def);
        }
        if (pool.length === 0) {
            this.pendingOffers = 0;
            return;
        }

        // Shuffle
        for (let i = pool.length - 1; i > 0; i--) {
            const j = RandomInt(0, i);
            const tmp = pool[i];
            pool[i] = pool[j];
            pool[j] = tmp;
        }

        const n = Math.min(3, pool.length);
        const options: RogueOfferOption[] = [];
        const offered: string[] = [];
        for (let i = 0; i < n; i++) {
            const def = pool[i];
            const cur = this.getUpgradeLevel(def.id);
            options.push({
                id: def.id,
                name: def.name,
                desc: def.desc,
                level: cur,
                maxLevel: def.maxLevel,
                rarity: def.rarity,
                evolves: cur + 1 >= def.maxLevel,
            });
            offered.push(def.id);
        }

        this.offeredIds = offered;
        this.offering = true;
        this.freezeEnemies(true);

        const player = PlayerResource.GetPlayer(PLAYER_ID);
        if (player) {
            CustomGameEventManager.Send_ServerToPlayer(player, "rogue_offer", { count: n, options });
        }
        this.publishState();
    }

    private OnPick(id: string): void {
        if (!this.offering || this.gameOver) return;

        let offered = false;
        for (const oid of this.offeredIds) {
            if (oid === id) {
                offered = true;
                break;
            }
        }
        if (!offered) return;

        const def = findUpgrade(id);
        if (!def) return;

        const cur = this.getUpgradeLevel(id);
        if (cur >= def.maxLevel) return;

        const next = cur + 1;
        this.upgradeLevels[id] = next;
        this.applyUpgrade(def, next);

        const hero = this.hero;
        if (hero && hero.IsAlive()) hero.Heal(hero.GetMaxHealth() * 0.1, undefined);

        this.offering = false;
        this.offeredIds = [];
        this.pendingOffers = Math.max(0, this.pendingOffers - 1);
        this.freezeEnemies(false);

        const player = PlayerResource.GetPlayer(PLAYER_ID);
        if (player) CustomGameEventManager.Send_ServerToPlayer(player, "rogue_offer_clear", {});

        print(`[roguelike] picked ${id} -> Lv${next}`);

        if (this.pendingOffers > 0) {
            Timers.CreateTimer(0.4, () => {
                this.tryOffer();
            });
        }
        this.publishState();
    }

    private applyUpgrade(def: UpgradeDef, level: number): void {
        const hero = this.hero;
        if (!hero) return;

        const existing = hero.FindModifierByName(def.modifier);
        if (existing) {
            existing.SetStackCount(level);
        } else {
            const modifier = hero.AddNewModifier(hero, undefined, def.modifier, {});
            if (modifier !== undefined) modifier.SetStackCount(level);
        }
    }

    private freezeEnemies(freeze: boolean): void {
        for (const info of this.enemies) {
            const unit = info.unit;
            if (!unit || unit.IsNull() || !unit.IsAlive()) continue;
            if (freeze) {
                unit.AddNewModifier(this.hero, undefined, "modifier_stunned", { duration: 600 });
            } else {
                unit.RemoveModifierByName("modifier_stunned");
            }
        }
    }

    // ------------------------------------------------------------------
    // Game over / restart
    // ------------------------------------------------------------------

    private onHeroDeath(): void {
        if (this.gameOver) return;
        this.gameOver = true;
        this.offering = false;
        this.offeredIds = [];
        this.pendingOffers = 0;
        this.shopOpen = false;
        this.clearEnemiesNoReward();

        const player = PlayerResource.GetPlayer(PLAYER_ID);
        if (player) CustomGameEventManager.Send_ServerToPlayer(player, "rogue_offer_clear", {});
        this.sendShop();
        print("[roguelike] game over");
        this.publishState();
    }

    private OnRestart(): void {
        if (!this.started) return;

        this.clearEnemiesNoReward();
        this.offering = false;
        this.offeredIds = [];
        this.pendingOffers = 0;
        this.shopOpen = false;
        this.upgradeLevels = {};
        this.ownedItems = {};
        this.gold = 0;
        this.level = 1;
        this.xp = 0;
        this.kills = 0;
        this.wave = 1;
        this.waveElapsed = 0;
        this.spawnElapsed = 0;
        this.runTime = 0;
        this.gameOver = false;
        this.lastPublishSecond = -1;

        const hero = this.hero;
        if (hero && !hero.IsNull()) {
            for (const def of UPGRADES) hero.RemoveModifierByName(def.modifier);
            this.removeAllItems(hero);
            if (!hero.IsAlive()) {
                hero.RespawnHero(false, false);
            }
            FindClearSpaceForUnit(hero, this.center, true);
            CenterCameraOnUnit(PLAYER_ID, hero);
            if (hero.FindModifierByName("modifier_rogue_base") === undefined) {
                hero.AddNewModifier(hero, undefined, "modifier_rogue_base", {});
            }
            hero.SetHealth(hero.GetMaxHealth());
            hero.SetGold(0, false);
        }

        this.sendShop();
        print("[roguelike] run restarted");
        this.publishState();
    }

    // ------------------------------------------------------------------
    // Shop / equipment
    // ------------------------------------------------------------------

    private ownedCount(): number {
        let n = 0;
        for (const _id in this.ownedItems) {
            if (this.ownedItems[_id]) n += 1;
        }
        return n;
    }

    private removeAllItems(hero: CDOTA_BaseNPC_Hero): void {
        // Slots 0-5 are the main inventory, 6-8 the backpack.
        for (let slot = 0; slot < 9; slot++) {
            const item = hero.GetItemInSlot(slot);
            if (item && !item.IsNull()) {
                hero.RemoveItem(item);
            }
        }
    }

    private OnToggleShop(): void {
        if (!this.started || this.gameOver) return;
        if (this.shopOpen) {
            this.closeShop();
        } else {
            this.openShop();
        }
    }

    private openShop(): void {
        if (this.shopOpen || this.offering) return;
        const hero = this.hero;
        if (!hero || hero.IsNull() || !hero.IsAlive()) return;
        this.shopOpen = true;
        this.freezeEnemies(true);
        this.publishState();
        this.sendShop();
        print("[roguelike] shop opened");
    }

    private closeShop(): void {
        if (!this.shopOpen) return;
        this.shopOpen = false;
        this.freezeEnemies(false);
        this.publishState();
        this.sendShop();
        print("[roguelike] shop closed");
        if (this.pendingOffers > 0) {
            Timers.CreateTimer(0.15, () => {
                this.tryOffer();
            });
        }
    }

    private sendShop(): void {
        const player = PlayerResource.GetPlayer(PLAYER_ID);
        if (!player) return;
        const items: RogueShopItem[] = [];
        for (const def of SHOP_ITEMS) {
            items.push({
                id: def.id,
                name: def.name,
                desc: def.desc,
                price: def.price,
                icon: def.icon,
                owned: this.ownedItems[def.id] ? 1 : 0,
            });
        }
        CustomGameEventManager.Send_ServerToPlayer(player, "rogue_shop_update", {
            open: this.shopOpen ? 1 : 0,
            gold: this.gold ?? 0,
            capacity: SHOP_CAPACITY,
            items,
        });
    }

    private OnBuy(id: string): void {
        if (!this.started || this.gameOver || !this.shopOpen) return;
        const hero = this.hero;
        if (!hero || hero.IsNull() || !hero.IsAlive()) return;

        const def = findShopItem(id);
        if (!def) return;
        this.ownedItems = this.ownedItems ?? {};
        this.gold = this.gold ?? 0;

        if (this.ownedItems[def.id]) {
            print(`[roguelike] buy rejected: already owned ${id}`);
            this.sendShop();
            return;
        }
        if (this.ownedCount() >= SHOP_CAPACITY) {
            print(`[roguelike] buy rejected: inventory full (${SHOP_CAPACITY})`);
            this.sendShop();
            return;
        }
        if (this.gold < def.price) {
            print(`[roguelike] buy rejected: not enough gold for ${id} (${this.gold}/${def.price})`);
            this.sendShop();
            return;
        }

        const item = CreateItem(def.item, undefined, hero);
        if (!item || item.IsNull()) {
            print(`[roguelike] failed to create item ${def.item}`);
            this.sendShop();
            return;
        }
        const added = hero.AddItem(item);
        if (!added || added.IsNull()) {
            print(`[roguelike] failed to add item ${def.item} to inventory`);
            item.RemoveSelf();
            this.sendShop();
            return;
        }

        this.ownedItems[def.id] = true;
        this.gold -= def.price;
        this.publishState();
        this.sendShop();
        print(`[roguelike] bought ${def.id} (${def.item}) for ${def.price}; gold left ${this.gold}`);
    }

    private publishState(): void {
        const state: RogueHudState = {
            wave: this.wave,
            kills: this.kills,
            level: this.level,
            xp: this.xp,
            xpNeed: this.xpNeeded(),
            alive: this.enemies.length,
            boss: this.bossActive ? 1 : 0,
            gameOver: this.gameOver ? 1 : 0,
            time: Math.floor(this.runTime),
            gold: this.gold ?? 0,
            shopOpen: this.shopOpen ? 1 : 0,
        };
        CustomNetTables.SetTableValue("rogue_hud", "state", state);
    }

    // Called after script_reload
    public Reload(): void {
        print("[roguelike] script reloaded");
        // New fields have no value on an instance that predates the reload.
        this.gold = this.gold ?? 0;
        this.ownedItems = this.ownedItems ?? {};
        this.shopOpen = false;
        if (this.hero) {
            // keep the current modifier levels in sync after code changes
            for (const def of UPGRADES) {
                const lvl = this.getUpgradeLevel(def.id);
                const existing = this.hero.FindModifierByName(def.modifier);
                if (existing) existing.SetStackCount(lvl);
            }
        }
        this.publishState();
        this.sendShop();
    }
}
