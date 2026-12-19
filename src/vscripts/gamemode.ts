import { reloadable } from "./lib/tstl-utils";
import { UPGRADES, UpgradeDef, findUpgrade } from "./roguelike/upgrades";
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
/** A wave has to be fully cleared: enemies to spawn = BASE + wave * PER. */
const WAVE_QUOTA_BASE = 10;
const WAVE_QUOTA_PER_WAVE = 5;
const SPAWN_INTERVAL = 1;
const BOSS_EVERY = 5;
const MAX_ALIVE = 120;
/** Max creeps in one spawn pulse (a "wave of the tide"). */
const MAX_PER_GROUP = 16;
const ARENA_HALF = 5000;

interface EnemyInfo {
    unit: CDOTA_BaseNPC;
    boss: boolean;
}

@reloadable
export class GameMode {
    private hero?: CDOTA_BaseNPC_Hero;
    private center = Vector(0, 0, 0);
    private enemies: EnemyInfo[] = [];
    private wave = 1;
    /** Enemies this wave will spawn (then the wave only ends when all are dead). */
    private waveQuota = 0;
    private waveSpawned = 0;
    private spawnElapsed = 0;
    private runTime = 0;
    private kills = 0;
    /** Native hero level last seen; every increase grants an upgrade pick. */
    private lastHeroLevel = 1;
    private gameOver = false;
    private started = false;
    private offering = false;
    /** True until the opening unique-upgrade draft has been picked. */
    private openingPending = false;
    /** Number of upgrade drafts earned while another one was still unpicked.
     *  They queue up instead of overwriting (顶掉) the current offer. */
    private pendingOffers = 0;
    private offeredIds: string[] = [];
    /** Last offer payload; re-sent while offering so a late-loading HUD still sees it. */
    private offerOptions: RogueOfferOption[] = [];
    private offerResendElapsed = 0;
    private upgradeLevels: Record<string, number> = {};
    private bossActive = false;
    private lastPublishSecond = -1;
    private chaseElapsed = 0;
    private autoAttackElapsed = 0;

    public static Precache(this: void, context: CScriptPrecacheContext) {
        PrecacheResource("particle", "particles/items_fx/chain_lightning.vpcf", context);
        // unique upgrade VFX
        PrecacheResource("particle", "particles/units/heroes/hero_sniper/sniper_shrapnel.vpcf", context);
        PrecacheResource("particle", "particles/units/heroes/hero_sniper/sniper_assassinate_line.vpcf", context);
        PrecacheResource("particle", "particles/units/heroes/hero_sniper/sniper_assassinate_impact_sparks.vpcf", context);
        PrecacheResource("particle", "particles/units/heroes/hero_sniper/sniper_base_attack_explosion.vpcf", context);
        PrecacheResource("particle", "particles/units/heroes/hero_medusa/medusa_bow_split_shot.vpcf", context);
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
        // Universal shop mode: every Dota item (incl. side shop / secret shop
        // items) can be bought from any shop once the hero is in shop range.
        GameRules.SetUseUniversalShopMode(true);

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

        this.lastHeroLevel = hero.GetLevel();
        hero.SetGold(0, false);
        if (hero.FindModifierByName("modifier_rogue_base") === undefined) {
            hero.AddNewModifier(hero, undefined, "modifier_rogue_base", {});
        }

        this.setupNativeShop();
        this.waveQuota = this.quotaForWave(this.wave);
        this.waveSpawned = 0;

        print("[roguelike] run started");
        this.publishState();
        // Delay a bit: the client Panorama HUD subscribes to "rogue_offer" a
        // moment after StartGame, so an immediate event would be missed.
        Timers.CreateTimer(2.0, () => {
            this.offerOpeningDraft();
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

    private onTick(): void {
        if (!this.started || this.gameOver) return;

        const hero = this.hero;
        if (!hero || hero.IsNull() || !hero.IsAlive()) {
            this.onHeroDeath();
            return;
        }

        // NOTE: upgrade offers no longer pause the game (side panel, pick whenever).
        this.runTime += TICK;
        this.spawnElapsed += TICK;

        if (this.spawnElapsed >= SPAWN_INTERVAL) {
            this.spawnElapsed -= SPAWN_INTERVAL;
            this.spawnGroup();
        }

        // Wave ends ONLY when the whole quota has spawned and every one of
        // them is dead. (No more timer-based "leftovers vanish" transition.)
        if ((this.waveQuota ?? 0) > 0
            && (this.waveSpawned ?? 0) >= this.waveQuota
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
            if (!hero.IsAttacking() && !hero.IsMoving()) {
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
            const heroPos = hero.GetAbsOrigin();
            for (const info of this.enemies) {
                const unit = info.unit;
                if (!unit || unit.IsNull() || !unit.IsAlive()) continue;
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

        // Re-send the current offer every 2s until picked: the Panorama HUD may
        // only subscribe to "rogue_offer" some seconds after the game starts.
        if (this.offering && this.offerOptions.length > 0) {
            this.offerResendElapsed = (this.offerResendElapsed ?? 0) + TICK;
            if (this.offerResendElapsed >= 2) {
                this.offerResendElapsed = 0;
                this.sendOffer();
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

    private quotaForWave(wave: number): number {
        return WAVE_QUOTA_BASE + wave * WAVE_QUOTA_PER_WAVE;
    }

    private onWaveStart(): void {
        print(`[roguelike] wave ${this.wave}`);
        this.waveQuota = this.quotaForWave(this.wave);
        this.waveSpawned = 0;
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
        this.spawnEnemy(unitName, true);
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
        if ((this.waveSpawned ?? 0) >= (this.waveQuota ?? 0)) return;
        if (this.enemies.length >= MAX_ALIVE) return;

        // A proper tide: every second a pulse, growing quickly with the wave,
        // but never more than the wave's quota (the rest of the wave must be
        // killed before the next wave starts).
        let count = 1 + Math.floor(this.wave / 2);
        count = Math.min(
            count,
            MAX_PER_GROUP,
            this.waveQuota - this.waveSpawned,
            MAX_ALIVE - this.enemies.length,
        );

        for (let i = 0; i < count; i++) {
            const unitName = this.pickUnitType();
            this.spawnEnemy(unitName, false);
            this.waveSpawned += 1;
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

    private spawnEnemy(unitName: string, boss: boolean): void {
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

        this.enemies.push({ unit, boss });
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
            if (info.boss) {
                hero.Heal(hero.GetMaxHealth() * 0.25, undefined);
            }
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

    /** Every N cleared waves an upgrade is offered. */
    private static readonly UPGRADE_EVERY_WAVES = 1;

    /**
     * End of a wave — called only once the whole quota spawned and all of them
     * are dead (no leftover cleanup). Every N waves an upgrade choice appears
     * in the side panel; the game keeps running — no pause.
     */
    private onWaveCleared(): void {
        if (this.wave % GameMode.UPGRADE_EVERY_WAVES !== 0) return;
        // A draft that is still unpicked must NOT be overwritten: queue it and
        // show it as soon as the player picks the current one.
        if (this.openingPending || this.offering) {
            this.pendingOffers = (this.pendingOffers ?? 0) + 1;
            return;
        }
        this.offerUpgrade();
    }

    /** Opening draft: the three unique upgrades (one pick). */
    private offerOpeningDraft(): void {
        const ids = ["unique_shrapnel", "unique_assassinate", "unique_split"];
        const options: RogueOfferOption[] = [];
        for (const id of ids) {
            const def = findUpgrade(id);
            if (!def) continue;
            options.push({
                id: def.id,
                name: def.name,
                desc: def.desc,
                level: 0,
                maxLevel: 1,
                rarity: def.rarity,
                evolves: false,
                icon: def.icon,
            });
        }
        if (options.length === 0) return;
        this.openingPending = true;
        this.offeredIds = ids;
        this.offering = true;
        this.offerOptions = options;
        this.offerResendElapsed = 0;
        this.sendOffer();
    }

    private sendOffer(): void {
        const player = PlayerResource.GetPlayer(PLAYER_ID);
        if (player) {
            CustomGameEventManager.Send_ServerToPlayer(player, "rogue_offer", {
                count: this.offerOptions.length,
                options: this.offerOptions,
            });
        }
    }

    private getUpgradeLevel(id: string): number {
        return this.upgradeLevels[id] ?? 0;
    }

    private offerUpgrade(): void {
        if (this.gameOver) return;
        const hero = this.hero;
        if (!hero || !hero.IsAlive()) return;

        const pool: UpgradeDef[] = [];
        for (const def of UPGRADES) {
            if (def.unique) continue; // unique upgrades come from the opening draft only
            if (this.getUpgradeLevel(def.id) < def.maxLevel) pool.push(def);
        }
        if (pool.length === 0) {
            this.offering = false;
            this.offeredIds = [];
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
                icon: def.icon,
            });
            offered.push(def.id);
        }

        this.offeredIds = offered;
        this.offering = true;
        this.offerOptions = options;
        this.offerResendElapsed = 0;
        this.sendOffer();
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
        if (def.unique) this.openingPending = false;

        this.offering = false;
        this.offeredIds = [];
        this.offerOptions = [];

        const player = PlayerResource.GetPlayer(PLAYER_ID);
        if (player) CustomGameEventManager.Send_ServerToPlayer(player, "rogue_offer_clear", {});

        print(`[roguelike] picked ${id} -> Lv${next}`);
        // Another draft was earned while this one was still open → show it now
        // (nothing gets overwritten/lost).
        if ((this.pendingOffers ?? 0) > 0) {
            this.pendingOffers -= 1;
            this.offerUpgrade();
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
        this.openingPending = false;
        this.pendingOffers = 0;
        this.clearEnemiesNoReward();

        const player = PlayerResource.GetPlayer(PLAYER_ID);
        if (player) CustomGameEventManager.Send_ServerToPlayer(player, "rogue_offer_clear", {});
        print("[roguelike] game over");
        this.publishState();
    }

    private OnRestart(): void {
        if (!this.started) return;

        this.clearEnemiesNoReward();
        this.offering = false;
        this.offeredIds = [];
        this.openingPending = false;
        this.pendingOffers = 0;
        this.upgradeLevels = {};
        this.kills = 0;
        this.wave = 1;
        this.waveQuota = this.quotaForWave(1);
        this.waveSpawned = 0;
        this.spawnElapsed = 0;
        this.runTime = 0;
        this.gameOver = false;
        this.lastPublishSecond = -1;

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
            this.lastHeroLevel = hero.GetLevel();
            FindClearSpaceForUnit(hero, this.center, true);
            CenterCameraOnUnit(PLAYER_ID, hero);
            if (hero.FindModifierByName("modifier_rogue_base") === undefined) {
                hero.AddNewModifier(hero, undefined, "modifier_rogue_base", {});
            }
            hero.SetHealth(hero.GetMaxHealth());
            hero.SetGold(0, false);
            this.resetHeroAbilities(hero);
        }

        this.setupNativeShop();
        this.offerOpeningDraft();
        print("[roguelike] run restarted");
        this.publishState();
    }

    /**
     * Native Dota shop support. The ent_dota_shop itself lives in the map
     * (rogue_arena.vmap: home shop, team 2, shopkeeper model). The flat template
     * map has no shop trigger, so spawn one huge home-shop trigger around the
     * arena: it makes hero "in range of shop", so native purchases (F4 opens the
     * shop, right-click an item buys it with native gold) go straight to the
     * inventory. Re-spawn on every run start so triggers don't pile up.
     */
    private setupNativeShop(): void {
        for (const trigger of Entities.FindAllByClassname("trigger_shop")) {
            trigger.RemoveSelf();
        }
        SpawnDOTAShopTriggerRadiusApproximate(Vector(0, 0, 0), 12000);
        const shops = Entities.FindAllByClassname("ent_dota_shop");
        print(`[roguelike] native shop setup: shops=${shops.length}`);
    }

    /**
     * ReplaceHeroWith gives a level-1 hero but its ability levels (and unspent
     * ability points) carry over from the previous run — reset them here.
     * The innate "Keen Scope" stays at level 1.
     */
    private resetHeroAbilities(hero: CDOTA_BaseNPC_Hero): void {
        const count = hero.GetAbilityCount();
        for (let i = 0; i < count; i++) {
            const ab = hero.GetAbilityByIndex(i);
            if (!ab) continue;
            if (ab.GetAbilityName() === "sniper_keen_scope") continue;
            if (ab.GetLevel() > 0) ab.SetLevel(0);
        }
        hero.SetAbilityPoints(1);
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

    private publishState(): void {
        const owned: RogueHudUpgrade[] = [];
        const levels = this.upgradeLevels ?? {};
        for (const def of UPGRADES) {
            const lv = levels[def.id] ?? 0;
            if (lv > 0) owned.push({ id: def.id, name: def.name, level: lv, rarity: def.rarity, desc: def.desc, icon: def.icon });
        }
        const state: RogueHudState = {
            wave: this.wave,
            kills: this.kills,
            heroLevel: this.hero ? this.hero.GetLevel() : 1,
            upgrades: owned,
            alive: this.enemies.length,
            boss: this.bossActive ? 1 : 0,
            gameOver: this.gameOver ? 1 : 0,
            time: Math.floor(this.runTime),
        };
        CustomNetTables.SetTableValue("rogue_hud", "state", state);
    }

    // Called after script_reload
    public Reload(): void {
        print("[roguelike] script reloaded");
        if (this.hero) {
            // keep the current modifier levels in sync after code changes
            for (const def of UPGRADES) {
                const lvl = this.getUpgradeLevel(def.id);
                const existing = this.hero.FindModifierByName(def.modifier);
                if (existing) existing.SetStackCount(lvl);
            }
        }
        this.publishState();
    }
}
