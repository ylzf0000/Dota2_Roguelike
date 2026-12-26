import { BaseModifier, registerModifier } from "../lib/dota_ts_adapter";
import { attackDamageFor, isSplitArrow, runSplitArrow } from "../roguelike/attack_context";
import { upgradeNumbers } from "../roguelike/upgrade_values";

// ---------------------------------------------------------------------------
// Crit feedback + "attack context" helpers
// ---------------------------------------------------------------------------

let lastCritTarget: number | undefined;
let lastCritTime = -100;

/** Called by GameMode.onEntityHurt to decide whether this hit gets a crit popup. */
export function consumeCritHit(victim: CDOTA_BaseNPC): boolean {
    if (lastCritTarget === undefined) return false;
    if (victim.GetEntityIndex() !== lastCritTarget) return false;
    if (GameRules.GetGameTime() - lastCritTime > 0.4) return false;
    lastCritTarget = undefined;
    return true;
}

/** 触发类伤害的全局放大器：由「触发专精」提供。 */
export function scaleProcDamage(hero: CDOTA_BaseNPC, amount: number): number {
    const m = hero.FindModifierByName("modifier_rogue_proc_mastery");
    if (!m) return amount;
    const numbers = upgradeNumbers("proc_mastery", m.GetStackCount());
    return amount * (1 + numbers.bonusPct / 100);
}

// ---------------------------------------------------------------------------
// Stat modifiers (stack count = upgrade level). Hidden so the buff bar stays clean.
// ---------------------------------------------------------------------------

@registerModifier()
export class modifier_rogue_damage extends BaseModifier {
    IsHidden(): boolean { return true; }
    DeclareFunctions(): ModifierFunction[] { return [ModifierFunction.PREATTACK_BONUS_DAMAGE]; }
    GetModifierPreAttack_BonusDamage(): number {
        return upgradeNumbers("damage", this.GetStackCount()).amount;
    }
}

@registerModifier()
export class modifier_rogue_attackspeed extends BaseModifier {
    IsHidden(): boolean { return true; }
    DeclareFunctions(): ModifierFunction[] { return [ModifierFunction.ATTACKSPEED_BONUS_CONSTANT]; }
    GetModifierAttackSpeedBonus_Constant(): number {
        return upgradeNumbers("attackspeed", this.GetStackCount()).amount;
    }
}

@registerModifier()
export class modifier_rogue_movespeed extends BaseModifier {
    IsHidden(): boolean { return true; }
    DeclareFunctions(): ModifierFunction[] { return [ModifierFunction.MOVESPEED_BONUS_CONSTANT]; }
    GetModifierMoveSpeedBonus_Constant(): number {
        return upgradeNumbers("movespeed", this.GetStackCount()).amount;
    }
}

@registerModifier()
export class modifier_rogue_health extends BaseModifier {
    IsHidden(): boolean { return true; }
    DeclareFunctions(): ModifierFunction[] {
        return [ModifierFunction.HEALTH_BONUS, ModifierFunction.HEALTH_REGEN_CONSTANT];
    }
    GetModifierHealthBonus(): number {
        return upgradeNumbers("health", this.GetStackCount()).amount;
    }
    GetModifierHealthRegenConstant(): number {
        return upgradeNumbers("health", this.GetStackCount()).evoRegen;
    }
}

@registerModifier()
export class modifier_rogue_regen extends BaseModifier {
    IsHidden(): boolean { return true; }
    DeclareFunctions(): ModifierFunction[] { return [ModifierFunction.HEALTH_REGEN_CONSTANT]; }
    GetModifierHealthRegenConstant(): number {
        return upgradeNumbers("regen", this.GetStackCount()).amount;
    }
}

@registerModifier()
export class modifier_rogue_armor extends BaseModifier {
    IsHidden(): boolean { return true; }
    DeclareFunctions(): ModifierFunction[] {
        return [ModifierFunction.PHYSICAL_ARMOR_BONUS, ModifierFunction.MAGICAL_RESISTANCE_BONUS];
    }
    GetModifierPhysicalArmorBonus(): number {
        return upgradeNumbers("armor", this.GetStackCount()).amount;
    }
    GetModifierMagicalResistanceBonus(): number {
        return upgradeNumbers("armor", this.GetStackCount()).evoMagicResist;
    }
}

@registerModifier()
export class modifier_rogue_range extends BaseModifier {
    IsHidden(): boolean { return true; }
    DeclareFunctions(): ModifierFunction[] { return [ModifierFunction.ATTACK_RANGE_BONUS]; }
    GetModifierAttackRangeBonus(): number {
        return upgradeNumbers("range", this.GetStackCount()).amount;
    }
}

// Starting buff on the hero: a little extra punch, armor and regen so the first
// waves are playable before any upgrades are picked.
@registerModifier()
export class modifier_rogue_base extends BaseModifier {
    IsHidden(): boolean { return true; }
    DeclareFunctions(): ModifierFunction[] {
        return [
            ModifierFunction.PREATTACK_BONUS_DAMAGE,
            ModifierFunction.PHYSICAL_ARMOR_BONUS,
            ModifierFunction.HEALTH_REGEN_CONSTANT,
            ModifierFunction.MANA_BONUS,
            ModifierFunction.MANA_REGEN_CONSTANT,
        ];
    }
    GetModifierPreAttack_BonusDamage(): number { return 15; }
    GetModifierPhysicalArmorBonus(): number { return 2; }
    GetModifierHealthRegenConstant(): number { return 3; }
    // Random skills only cost cooldowns: huge mana pool lets every native ability cast freely.
    GetModifierManaBonus(): number { return 5000; }
    GetModifierConstantManaRegen(): number { return 500; }
}

/**
 * Melee hero base buff (Juggernaut): closer to the fight, so he gets extra
 * bulk, armor, regen and 12% attack lifesteal to stay alive without items.
 */
@registerModifier()
export class modifier_rogue_base_melee extends BaseModifier {
    IsHidden(): boolean { return true; }
    DeclareFunctions(): ModifierFunction[] {
        return [
            ModifierFunction.PREATTACK_BONUS_DAMAGE,
            ModifierFunction.PHYSICAL_ARMOR_BONUS,
            ModifierFunction.HEALTH_REGEN_CONSTANT,
            ModifierFunction.HEALTH_BONUS,
            ModifierFunction.ON_ATTACK_LANDED,
            ModifierFunction.MANA_BONUS,
            ModifierFunction.MANA_REGEN_CONSTANT,
        ];
    }
    GetModifierPreAttack_BonusDamage(): number { return 20; }
    GetModifierPhysicalArmorBonus(): number { return 4; }
    GetModifierHealthRegenConstant(): number { return 4; }
    GetModifierHealthBonus(): number { return 250; }
    GetModifierManaBonus(): number { return 5000; }
    GetModifierConstantManaRegen(): number { return 500; }
    OnAttackLanded(event: ModifierAttackEvent): void {
        if (!IsServer()) return;
        const parent = this.GetParent();
        if (event.attacker !== parent) return;
        const heal = attackDamageFor(event.damage) * 0.12;
        if (heal > 0 && parent.IsAlive()) parent.Heal(heal, undefined);
    }
}

/**
 * Phantom Assassin base buff: agile melee assassin — HP, damage, armor, regen
 * and a small innate evasion. Pure positive.
 */
@registerModifier()
export class modifier_rogue_base_assassin extends BaseModifier {
    IsHidden(): boolean { return true; }
    DeclareFunctions(): ModifierFunction[] {
        return [
            ModifierFunction.PREATTACK_BONUS_DAMAGE,
            ModifierFunction.PHYSICAL_ARMOR_BONUS,
            ModifierFunction.HEALTH_REGEN_CONSTANT,
            ModifierFunction.HEALTH_BONUS,
            ModifierFunction.EVASION_CONSTANT,
            ModifierFunction.MANA_BONUS,
            ModifierFunction.MANA_REGEN_CONSTANT,
        ];
    }
    GetModifierPreAttack_BonusDamage(): number { return 16; }
    GetModifierPhysicalArmorBonus(): number { return 3; }
    GetModifierHealthRegenConstant(): number { return 4; }
    GetModifierHealthBonus(): number { return 180; }
    GetModifierEvasion_Constant(_event: ModifierAttackEvent): number { return 8; }
    GetModifierManaBonus(): number { return 5000; }
    GetModifierConstantManaRegen(): number { return 500; }
}

/** True while a draft / shop panel is open (gameplay is frozen, so procs must not tick). */
function isDraftPaused(): boolean {
    const addon = GameRules.Addon as unknown as {
        offering?: boolean;
        openingPending?: boolean;
    };
    if (!addon) return false;
    return addon.offering === true || addon.openingPending === true;
}

/** 铁壁契约：最大生命 +15%（由升级数值固化，不可移除的纯增益）。 */
@registerModifier()
export class modifier_rogue_contract_bulwark extends BaseModifier {
    IsHidden(): boolean { return true; }
    DeclareFunctions(): ModifierFunction[] { return [ModifierFunction.HEALTH_BONUS]; }
    GetModifierHealthBonus(): number {
        const parent = this.GetParent();
        return Math.round(parent.GetBaseMaxHealth() * 0.15);
    }
}

// ---------------------------------------------------------------------------
// Crit: procedural 8%/level, 200% (300% at max level).
// ---------------------------------------------------------------------------

@registerModifier()
export class modifier_rogue_crit extends BaseModifier {
    IsHidden(): boolean { return true; }
    DeclareFunctions(): ModifierFunction[] { return [ModifierFunction.PREATTACK_CRITICALSTRIKE]; }
    GetModifierPreAttack_CriticalStrike(event: ModifierAttackEvent): number {
        if (!IsServer()) return 0;
        // Split arrows inherit the primary attack's damage (incl. its crit);
        // rolling crit again for the synthetic fake attack would just add a
        // bogus crit sound / popup on the tiny fake damage.
        if (isSplitArrow()) return 0;
        const parent = this.GetParent();
        if (event.attacker !== parent) return 0;
        const lvl = this.GetStackCount();
        if (lvl <= 0) return 0;
        const v = upgradeNumbers("crit", lvl);
        if (RandomInt(1, 100) <= v.chance) {
            // 「暴击转化」: every 1% crit chance adds extra crit damage.
            let multPct = v.multPct;
            const conv = parent.FindModifierByName("modifier_rogue_crit_convert");
            if (conv) {
                const perChance = upgradeNumbers("crit_convert", conv.GetStackCount()).perChancePct;
                multPct += v.chance * perChance;
            }
            if (event.target !== undefined && event.target !== null) {
                lastCritTarget = event.target.GetEntityIndex();
                lastCritTime = GameRules.GetGameTime();
            }
            // 暴击反馈：短促的爆头音效（原生 Hero_Sniper.HeadShot 事件）。
            EmitSoundOn("Hero_Sniper.HeadShot", parent);
            return multPct / 100;
        }
        return 0;
    }
}

// ---------------------------------------------------------------------------
// On-attack proc modifiers.
// ---------------------------------------------------------------------------

@registerModifier()
export class modifier_rogue_lifesteal extends BaseModifier {
    IsHidden(): boolean { return true; }
    DeclareFunctions(): ModifierFunction[] { return [ModifierFunction.ON_ATTACK_LANDED]; }
    OnAttackLanded(event: ModifierAttackEvent): void {
        if (!IsServer()) return;
        const parent = this.GetParent();
        if (event.attacker !== parent) return;
        const target = event.target;
        if (!target || target.IsNull()) return;
        const lvl = this.GetStackCount();
        const v = upgradeNumbers("lifesteal", lvl);
        // Split arrows are fake PerformAttack calls: use the real arrow damage.
        let heal = attackDamageFor(event.damage) * (v.pct / 100);
        if (v.evoHealPct > 0) heal += parent.GetMaxHealth() * (v.evoHealPct / 100);
        if (heal > 0 && parent.IsAlive()) parent.Heal(heal, undefined);
    }
}

@registerModifier()
export class modifier_rogue_splash extends BaseModifier {
    IsHidden(): boolean { return true; }
    DeclareFunctions(): ModifierFunction[] { return [ModifierFunction.ON_ATTACK_LANDED]; }
    OnAttackLanded(event: ModifierAttackEvent): void {
        if (!IsServer()) return;
        const parent = this.GetParent();
        if (event.attacker !== parent) return;
        const target = event.target;
        if (!target || target.IsNull() || target === parent) return;
        const lvl = this.GetStackCount();
        const v = upgradeNumbers("splash", lvl);
        const radius = v.radius;
        const frac = v.pct / 100;
        const enemies = FindUnitsInRadius(
            parent.GetTeamNumber(),
            target.GetAbsOrigin(),
            undefined,
            radius,
            UnitTargetTeam.ENEMY,
            UnitTargetType.BASIC | UnitTargetType.HERO,
            UnitTargetFlags.NONE,
            FindOrder.ANY,
            false,
        );
        for (const enemy of enemies) {
            if (enemy === target) continue;
            if (!enemy.IsAlive()) continue;
            ApplyDamage({
                victim: enemy,
                attacker: parent,
                damage: scaleProcDamage(parent, attackDamageFor(event.damage) * frac),
                damage_type: DamageTypes.PHYSICAL,
            });
        }
    }
}

@registerModifier()
export class modifier_rogue_chain extends BaseModifier {
    private attacks = 0;

    IsHidden(): boolean { return true; }
    DeclareFunctions(): ModifierFunction[] { return [ModifierFunction.ON_ATTACK_LANDED]; }
    OnAttackLanded(event: ModifierAttackEvent): void {
        if (!IsServer()) return;
        const parent = this.GetParent();
        if (event.attacker !== parent) return;
        this.attacks += 1;
        if (this.attacks % 4 !== 0) return;

        const target = event.target;
        if (!target || target.IsNull()) return;
        // The struck unit may already be dead from the 4th hit itself — use its
        // last position as the origin of the bounce search anyway.
        const origin = target.GetAbsOrigin();

        const lvl = this.GetStackCount();
        const v = upgradeNumbers("chain", lvl);
        const jumps = v.jumps;
        const dmg = v.damage;

        const enemies = FindUnitsInRadius(
            parent.GetTeamNumber(),
            origin,
            undefined,
            600,
            UnitTargetTeam.ENEMY,
            UnitTargetType.BASIC | UnitTargetType.HERO,
            UnitTargetFlags.NONE,
            FindOrder.CLOSEST,
            false,
        );

        const heroOrigin = parent.GetAbsOrigin();
        let hits = 0;
        let from = heroOrigin;
        for (const enemy of enemies) {
            if (enemy === target) continue;
            if (hits >= jumps) break;
            if (!enemy.IsAlive()) continue;
            hits += 1;
            const to = enemy.GetAbsOrigin();
            this.zap(from, to);
            ApplyDamage({
                victim: enemy,
                attacker: parent,
                damage: scaleProcDamage(parent, dmg),
                damage_type: DamageTypes.MAGICAL,
            });
            from = to;
        }

        if (hits === 0 && target.IsAlive()) {
            // Nobody else nearby: the bolt still strikes the primary target.
            this.zap(heroOrigin, origin);
            ApplyDamage({
                victim: target,
                attacker: parent,
                damage: scaleProcDamage(parent, dmg),
                damage_type: DamageTypes.MAGICAL,
            });
        }
    }

    /** Visible lightning arc from one point to another. */
    private zap(from: Vector, to: Vector): void {
        const fx = ParticleManager.CreateParticle(
            "particles/items_fx/chain_lightning.vpcf",
            ParticleAttachment.WORLDORIGIN,
            undefined,
        );
        ParticleManager.SetParticleControl(fx, 0, Vector(from.x, from.y, from.z + 40));
        ParticleManager.SetParticleControl(fx, 1, Vector(to.x, to.y, to.z + 40));
        Timers.CreateTimer(0.6, () => {
            ParticleManager.DestroyParticle(fx, false);
            ParticleManager.ReleaseParticleIndex(fx);
        });
    }
}

@registerModifier()
export class modifier_rogue_burn extends BaseModifier {
    IsHidden(): boolean { return true; }
    DeclareFunctions(): ModifierFunction[] { return [ModifierFunction.ON_ATTACK_LANDED]; }
    OnAttackLanded(event: ModifierAttackEvent): void {
        if (!IsServer()) return;
        const parent = this.GetParent();
        if (event.attacker !== parent) return;
        const target = event.target;
        if (!target || target.IsNull() || !target.IsAlive() || target === parent) return;
        const lvl = this.GetStackCount();
        const duration = upgradeNumbers("burn", lvl).duration;
        const existing = target.FindModifierByName("modifier_rogue_burn_dot");
        if (existing) {
            existing.SetDuration(duration, true);
            existing.SetStackCount(lvl);
        } else {
            const dot = target.AddNewModifier(parent, undefined, "modifier_rogue_burn_dot", { duration });
            if (dot !== undefined) dot.SetStackCount(lvl);
        }
    }
}

@registerModifier()
export class modifier_rogue_burn_dot extends BaseModifier {
    IsDebuff(): boolean { return true; }
    IsHidden(): boolean { return true; }
    OnCreated(): void {
        if (IsServer()) this.StartIntervalThink(0.5);
    }
    OnIntervalThink(): void {
        if (!IsServer()) return;
        const parent = this.GetParent();
        if (!parent || parent.IsNull() || !parent.IsAlive()) return;
        const lvl = this.GetStackCount();
        const dps = upgradeNumbers("burn", lvl).dps;
        const caster = this.GetCaster();
        const attacker: CDOTA_BaseNPC = caster ?? parent;
        ApplyDamage({
            victim: parent,
            attacker,
            damage: scaleProcDamage(attacker, dps * 0.5),
            damage_type: DamageTypes.MAGICAL,
        });
    }
}

// ---------------------------------------------------------------------------
// Enemy difficulty scaling (stack count = wave number, +2 for bosses).
// ---------------------------------------------------------------------------

@registerModifier()
export class modifier_rogue_creep extends BaseModifier {
    private applied = false;
    /** Extra percentages from the wave-table spawn batch (AddNewModifier kv). */
    private extraHpPct = 0;
    private extraDmgPct = 0;
    IsHidden(): boolean { return true; }
    DeclareFunctions(): ModifierFunction[] {
        const funcs: ModifierFunction[] = [ModifierFunction.MOVESPEED_BONUS_PERCENTAGE];
        // Hero units (elite heroes / bosses) are real CDOTA_BaseNPC_Hero instances, so
        // GameMode.scaleCreep() can force a stat recalculation with CalculateStatBonus(true)
        // and these engine callbacks scale them. Regular creeps do NOT have that method
        // (and SetStackCount alone never re-evaluates the callbacks → they stayed at the
        // stack-0 value), so for them the absolute stats are applied directly in OnCreated.
        const parent = this.GetParent();
        if (parent && parent.IsHero()) {
            funcs.push(ModifierFunction.EXTRA_HEALTH_PERCENTAGE, ModifierFunction.BASEDAMAGEOUTGOING_PERCENTAGE);
        }
        return funcs;
    }
    /** Creeps must be able to reach the hero to actually hit him. */
    GetModifierMoveSpeedBonus_Percentage(): number {
        return 25;
    }
    GetModifierExtraHealthPercentage(): number {
        const stack = this.GetStackCount();
        // Exponential scaling: wave 1 = 10% of base HP, ×1.18 per wave
        // (wave 10 ≈ 44%, wave 15 ≈ 100%, wave 20 ≈ 232%, wave 24 ≈ 450%, wave 30 ≈ 1220%).
        return Math.round((0.10 * Math.pow(1.18, stack - 1) - 1) * 100) + this.extraHpPct;
    }
    GetModifierBaseDamageOutgoing_Percentage(): number {
        const stack = this.GetStackCount();
        // 35% at wave 1, ×1.10 per wave (wave 10 ≈ 83%, wave 20 ≈ 214%, wave 24 ≈ 313%, wave 30 ≈ 553%).
        return Math.round((0.35 * Math.pow(1.10, stack - 1) - 1) * 100) + this.extraDmgPct;
    }
    /** Non-hero creeps: write the scaled HP / base damage straight onto the unit. */
    private applyCreepScaling(parent: CDOTA_BaseNPC): void {
        const stack = Math.max(1, this.GetStackCount());
        const hpMult = 0.10 * Math.pow(1.18, stack - 1) * (1 + this.extraHpPct / 100);
        const dmgMult = 0.35 * Math.pow(1.10, stack - 1) * (1 + this.extraDmgPct / 100);
        const maxHp = parent.GetBaseMaxHealth() * hpMult;
        parent.SetBaseMaxHealth(maxHp);
        parent.SetMaxHealth(maxHp);
        parent.SetHealth(maxHp);
        parent.SetBaseDamageMin(parent.GetBaseDamageMin() * dmgMult);
        parent.SetBaseDamageMax(parent.GetBaseDamageMax() * dmgMult);
    }
    OnCreated(kv?: { hpPct?: number; dmgPct?: number }): void {
        if (kv) {
            this.extraHpPct = kv.hpPct ?? 0;
            this.extraDmgPct = kv.dmgPct ?? 0;
        }
        if (!IsServer()) return;
        // OnCreated runs while the stack count is still 0 (GameMode sets it right after
        // AddNewModifier), so read the stack and apply everything one tick later.
        Timers.CreateTimer(0.05, () => {
            const parent = this.GetParent();
            if (!parent || parent.IsNull() || !parent.IsAlive()) return;
            if (!this.applied) {
                this.applied = true;
                if (!parent.IsHero()) this.applyCreepScaling(parent);
            }
            // Keep the scaled unit at full health when the max-health bonus lands.
            parent.SetHealth(parent.GetMaxHealth());
        });
    }
}

// ---------------------------------------------------------------------------
// Unique opening-draft modifiers (max level 1, only from the opening draft)
// ---------------------------------------------------------------------------

/** 从 from 向 to 打一道「暗杀」弹道（暗杀技能自己的那一整套粒子）。范围处决的每个目标都会各来一发。 */
/** 被动暗杀的追踪弹：通过隐藏技能 ability_rogue_bolt 的 OnProjectileHit_ExtraData 在命中那一刻结算伤害。 */
export function fireAssassinateBolt(hero: CDOTA_BaseNPC_Hero, target: CDOTA_BaseNPC, dmg: number): void {
    const ab = hero.FindAbilityByName("ability_rogue_bolt");
    if (!ab) {
        ApplyDamage({ victim: target, attacker: hero, damage: dmg, damage_type: DamageTypes.MAGICAL });
        return;
    }
    ProjectileManager.CreateTrackingProjectile({
        Ability: ab,
        Source: hero,
        Target: target,
        EffectName: "particles/units/heroes/hero_sniper/sniper_base_attack.vpcf",
        iMoveSpeed: 2800,
        bDodgeable: false,
        bSuppressTargetCheck: true,
        bProvidesVision: false,
        ExtraData: { dmg: dmg },
    });
}
export function fxAssassinateBeam(from: Vector, to: Vector): void {
    const toPt = Vector(to.x, to.y, to.z + 60);
    // The old line/line_b/line_c/light/glow/startpoint/startpoint_light/rings
    // batch + sniper_assassinate.vpcf was wrong: those systems read CP3 / CP9
    // (not CP0/CP1).  We never set CP3/CP9, so every one of them collapsed to
    // the same default point and rendered as a bright glowing dot that hung
    // around for 0.45s after every proc.  Keep ONLY the two CP1-driven impact
    // particles here; the visible shot itself is the tracking projectile.
    for (const pName of [
        "particles/units/heroes/hero_sniper/sniper_assassinate_impact_sparks.vpcf",
        "particles/units/heroes/hero_sniper/sniper_assassinate_impact_blood.vpcf",
    ]) {
        const fx = ParticleManager.CreateParticle(pName, ParticleAttachment.WORLDORIGIN, undefined);
        // Both effects emit around control point 1 (verified from their vpcf).
        ParticleManager.SetParticleControl(fx, 1, toPt);
        Timers.CreateTimer(0.45, () => {
            ParticleManager.DestroyParticle(fx, false);
            ParticleManager.ReleaseParticleIndex(fx);
        });
    }
}

@registerModifier()
export class modifier_rogue_u_shrapnel extends BaseModifier {
    IsHidden(): boolean { return true; }
    DeclareFunctions(): ModifierFunction[] { return [ModifierFunction.ON_ATTACK_LANDED]; }
    OnAttackLanded(event: ModifierAttackEvent): void {
        if (!IsServer()) return;
        const parent = this.GetParent();
        if (event.attacker !== parent) return;
        const target = event.target;
        if (!target || target.IsNull()) return;
        const lvl = Math.max(1, this.GetStackCount());
        const v = upgradeNumbers("unique_shrapnel", lvl);
        if (RandomInt(1, 100) > v.chance) return;
        const pos = target.GetAbsOrigin();
        // VISUAL: the real Sniper Shrapnel barrage rains shells around the target
        // (the ability's own vpcf, world anchored at control point 0).
        const fx = ParticleManager.CreateParticle(
            "particles/units/heroes/hero_sniper/sniper_shrapnel.vpcf",
            ParticleAttachment.WORLDORIGIN,
            undefined,
        );
        ParticleManager.SetParticleControl(fx, 0, pos);
        Timers.CreateTimer(5.0, () => {
            ParticleManager.DestroyParticle(fx, false);
            ParticleManager.ReleaseParticleIndex(fx);
        });
        // 独立数值（不依赖英雄是否抽到原生榴霰弹技能），随独特强化等级成长。
        const dmg = v.baseDamage * v.dmgMult;
        const radius = v.baseRadius * v.radiusMult;
        // 持续伤害：0 / 0.5 / 1.0 / 1.5 / 2.0 秒 共 5 跳（之前只有第一下）。
        const tickCount = 5;
        for (let i = 0; i < tickCount; i++) {
            Timers.CreateTimer(i * 0.5, () => {
                const list = FindUnitsInRadius(
                    parent.GetTeamNumber(),
                    pos,
                    undefined,
                    radius,
                    UnitTargetTeam.ENEMY,
                    UnitTargetType.BASIC | UnitTargetType.HERO,
                    UnitTargetFlags.NONE,
                    FindOrder.ANY,
                    false,
                );
                for (const enemy of list) {
                    if (!enemy || enemy.IsNull() || !enemy.IsAlive()) continue;
                    ApplyDamage({ victim: enemy, attacker: parent, damage: scaleProcDamage(parent, dmg), damage_type: DamageTypes.PHYSICAL });
                }
            });
        }
        print(`[roguelike] proc shrapnel dmg=${dmg} r=${radius} ticks=${tickCount}`);
    }
}

@registerModifier()
export class modifier_rogue_u_assassinate extends BaseModifier {
    IsHidden(): boolean { return true; }
    DeclareFunctions(): ModifierFunction[] { return [ModifierFunction.ON_ATTACK_LANDED]; }
    OnAttackLanded(event: ModifierAttackEvent): void {
        if (!IsServer()) return;
        const parent = this.GetParent();
        if (event.attacker !== parent) return;
        const target = event.target;
        if (!target || target.IsNull()) return;
        // NOTE: do not require target.IsAlive() here — ON_ATTACK_LANDED fires
        // after the hit resolved, and with our scaling most creeps die to the
        // very attack that procs. Requiring IsAlive made 暗杀 never trigger.
        const lvl = Math.max(1, this.GetStackCount());
        const v = upgradeNumbers("unique_assassinate", lvl);
        if (RandomInt(1, 100) > v.chance) return;
        const pos = target.GetAbsOrigin();
        const from = parent.GetAbsOrigin();
        // Only CP1-driven impact VFX at the target (sparks + blood).  The
        // old CP3/CP9 line & glow batch collapsed into a bright dot.
        fxAssassinateBeam(from, pos);
        // Native Assassinate sounds — the exact events the real ability plays.
        EmitSoundOn("Ability.Assassinate", parent);
        EmitSoundOn("Hero_Sniper.AssassinateDamage", target);
        ScreenShake(pos, 22, 100, 0.4, 3000, 0, true);
        const hero = parent as CDOTA_BaseNPC_Hero;
        const dmg = v.baseDamage * v.dmgMult;
        // 用追踪弹（ProjectileManager.CreateTrackingProjectile + 隐藏技能 ability_rogue_bolt 的
        // OnProjectileHit_ExtraData）→ 伤害只在弹道真正命中目标的那一刻结算（目标逃跑也会追上）。
        const procDmg = scaleProcDamage(hero, dmg);
        fireAssassinateBolt(hero, target, procDmg);
        if (hero.FindModifierByName("modifier_rogue_assassinate_aoe") !== undefined) {
            const area = FindUnitsInRadius(
                parent.GetTeamNumber(),
                pos,
                undefined,
                550,
                UnitTargetTeam.ENEMY,
                UnitTargetType.BASIC | UnitTargetType.HERO,
                UnitTargetFlags.NONE,
                FindOrder.ANY,
                false,
            );
            for (const other of area) {
                if (!other || other.IsNull() || other === target || !other.IsAlive()) continue;
                fxAssassinateBeam(parent.GetAbsOrigin(), other.GetAbsOrigin());
                fireAssassinateBolt(hero, other, procDmg);
            }
        }
        print(`[roguelike] proc assassinate dmg=${dmg}`);
    }
}

@registerModifier()
export class modifier_rogue_u_split extends BaseModifier {
    IsHidden(): boolean { return true; }
    DeclareFunctions(): ModifierFunction[] { return [ModifierFunction.ON_ATTACK_LANDED]; }
    OnAttackLanded(event: ModifierAttackEvent): void {
        if (!IsServer()) return;
        const parent = this.GetParent();
        if (event.attacker !== parent) return;
        // Split arrows are extra attacks: never let them split again.
        if (isSplitArrow()) return;
        const target = event.target;
        if (!target || target.IsNull()) return;
        const lvl = Math.max(1, this.GetStackCount());
        const v = upgradeNumbers("unique_split", lvl);
        const maxTargets = v.targets;
        const splitFactor = v.factorPct / 100;
        const enemies = FindUnitsInRadius(
            parent.GetTeamNumber(),
            target.GetAbsOrigin(),
            undefined,
            400,
            UnitTargetTeam.ENEMY,
            UnitTargetType.BASIC | UnitTargetType.HERO,
            UnitTargetFlags.NONE,
            FindOrder.CLOSEST,
            false,
        );
        let n = 0;
        for (const enemy of enemies) {
            if (enemy === target) continue;
            if (n >= maxTargets) break;
            if (!enemy.IsAlive()) continue;
            n += 1;
            const splitDmg = attackDamageFor(event.damage) * splitFactor;
            // 让每支分裂箭走一次 fake PerformAttack：这会正常触发黯灭等攻击特效/法球
            // 和其余 ON_ATTACK_LANDED 钩子（一次）。上下文让分裂箭不再递归分裂，
            // 也让只认「普通攻击」的强化忽略它；lifesteal/splash 用真实 splitDmg。
            runSplitArrow(splitDmg, () => {
                (parent as CDOTA_BaseNPC).PerformAttack(enemy, true, true, true, true, true, true, false);
            });
            // 假攻击本身几乎无伤害：真正的 55%+ 箭伤在这里补上。
            ApplyDamage({ victim: enemy, attacker: parent, damage: splitDmg, damage_type: DamageTypes.PHYSICAL });
            // 每根分裂箭都有一发看得见的弹道 —— 用该英雄自己的普攻弹道（GetRangedProjectileName），
            // 狙击手就是 sniper_base_attack.vpcf；以后换别的英雄也自动用它自己的。
            const projFx = parent.GetRangedProjectileName();
            ProjectileManager.CreateTrackingProjectile({
                Target: enemy,
                Source: parent,
                EffectName: projFx !== "" ? projFx : "particles/units/heroes/hero_sniper/sniper_base_attack.vpcf",
                iMoveSpeed: 1500,
                bDodgeable: false,
                bSuppressTargetCheck: true,
                bProvidesVision: false,
            });
            // VISUAL: each bounced hit pops like a sniper bullet impact.
            const hit = ParticleManager.CreateParticle(
                "particles/units/heroes/hero_sniper/sniper_base_attack_explosion.vpcf",
                ParticleAttachment.ABSORIGIN_FOLLOW,
                enemy,
            );
            Timers.CreateTimer(0.8, () => {
                ParticleManager.DestroyParticle(hit, false);
                ParticleManager.ReleaseParticleIndex(hit);
            });
        }
        if (n > 0) {
            // VISUAL: Medusa split-shot bow flash on the hero.
            const bow = ParticleManager.CreateParticle(
                "particles/units/heroes/hero_medusa/medusa_bow_split_shot.vpcf",
                ParticleAttachment.ABSORIGIN_FOLLOW,
                parent,
            );
            Timers.CreateTimer(0.6, () => {
                ParticleManager.DestroyParticle(bow, false);
                ParticleManager.ReleaseParticleIndex(bow);
            });
        }
    }
}

// ---------------------------------------------------------------------------
// Session 59: melee (Juggernaut) uniques + dash guard
// ---------------------------------------------------------------------------

/** 剑刃风暴：每 N 次普攻触发一次持续旋风的触发器。 */
@registerModifier()
export class modifier_rogue_u_whirlwind extends BaseModifier {
    private attacks = 0;

    IsHidden(): boolean { return true; }
    DeclareFunctions(): ModifierFunction[] { return [ModifierFunction.ON_ATTACK_LANDED]; }
    OnAttackLanded(event: ModifierAttackEvent): void {
        if (!IsServer()) return;
        const parent = this.GetParent();
        if (event.attacker !== parent) return;
        if (isSplitArrow()) return;
        this.attacks += 1;
        const lvl = Math.max(1, this.GetStackCount());
        const v = upgradeNumbers("unique_whirlwind", lvl);
        if (this.attacks % Math.max(1, Math.floor(v.interval)) !== 0) return;
        if (parent.FindModifierByName("modifier_rogue_whirlwind_spin") !== undefined) return;
        const spin = parent.AddNewModifier(parent, undefined, "modifier_rogue_whirlwind_spin", { duration: v.duration });
        if (spin !== undefined) spin.SetStackCount(lvl);
        if (parent.IsHero()) parent.CalculateStatBonus(true);
    }
}

/** 剑刃风暴旋转态：每 0.4s 对周围敌人造成伤害，并 +15% 移速。 */
@registerModifier()
export class modifier_rogue_whirlwind_spin extends BaseModifier {
    IsHidden(): boolean { return true; }
    IsPurgable(): boolean { return false; }
    DeclareFunctions(): ModifierFunction[] { return [ModifierFunction.MOVESPEED_BONUS_PERCENTAGE]; }
    GetModifierMoveSpeedBonus_Percentage(): number {
        return upgradeNumbers("unique_whirlwind", Math.max(1, this.GetStackCount())).msPct;
    }
    OnCreated(): void {
        if (!IsServer()) return;
        const parent = this.GetParent();
        const lvl = Math.max(1, this.GetStackCount());
        const v = upgradeNumbers("unique_whirlwind", lvl);
        EmitSoundOn("Hero_Juggernaut.BladeFuryStart", parent);
        const fx = ParticleManager.CreateParticle(
            "particles/units/heroes/hero_juggernaut/juggernaut_blade_fury.vpcf",
            ParticleAttachment.ABSORIGIN_FOLLOW,
            parent,
        );
        Timers.CreateTimer(v.duration, () => {
            ParticleManager.DestroyParticle(fx, false);
            ParticleManager.ReleaseParticleIndex(fx);
        });
        this.StartIntervalThink(0.4);
    }
    OnIntervalThink(): void {
        if (!IsServer()) return;
        const parent = this.GetParent();
        if (!parent || parent.IsNull() || !parent.IsAlive()) return;
        const lvl = Math.max(1, this.GetStackCount());
        const v = upgradeNumbers("unique_whirlwind", lvl);
        const enemies = FindUnitsInRadius(
            parent.GetTeamNumber(),
            parent.GetAbsOrigin(),
            undefined,
            v.radius,
            UnitTargetTeam.ENEMY,
            UnitTargetType.BASIC | UnitTargetType.HERO,
            UnitTargetFlags.NONE,
            FindOrder.ANY,
            false,
        );
        const tickDmg = scaleProcDamage(parent, v.dps * 0.4);
        for (const enemy of enemies) {
            if (!enemy || enemy.IsNull() || !enemy.IsAlive()) continue;
            ApplyDamage({
                victim: enemy,
                attacker: parent,
                damage: tickDmg,
                damage_type: DamageTypes.MAGICAL,
            });
        }
    }
}

/** 饮血斩：每 N 次普攻对目标及周围范围造成攻击力倍率伤害，并按伤害吸血。 */
@registerModifier()
export class modifier_rogue_u_blood_slash extends BaseModifier {
    private attacks = 0;

    IsHidden(): boolean { return true; }
    DeclareFunctions(): ModifierFunction[] { return [ModifierFunction.ON_ATTACK_LANDED]; }
    OnAttackLanded(event: ModifierAttackEvent): void {
        if (!IsServer()) return;
        const parent = this.GetParent();
        if (event.attacker !== parent) return;
        if (isSplitArrow()) return;
        const target = event.target;
        if (!target || target.IsNull()) return;
        this.attacks += 1;
        const lvl = Math.max(1, this.GetStackCount());
        const v = upgradeNumbers("unique_blood_slash", lvl);
        if (this.attacks % Math.max(1, Math.floor(v.interval)) !== 0) return;

        const slashDmg = scaleProcDamage(parent, attackDamageFor(event.damage) * (v.bonusPct / 100));
        if (slashDmg <= 0) return;
        let total = 0;
        if (target.IsAlive()) {
            ApplyDamage({ victim: target, attacker: parent, damage: slashDmg, damage_type: DamageTypes.PHYSICAL });
            total += slashDmg;
        }
        const nearby = FindUnitsInRadius(
            parent.GetTeamNumber(),
            target.GetAbsOrigin(),
            undefined,
            v.radius,
            UnitTargetTeam.ENEMY,
            UnitTargetType.BASIC | UnitTargetType.HERO,
            UnitTargetFlags.NONE,
            FindOrder.ANY,
            false,
        );
        const splashDmg = slashDmg * 0.6;
        for (const enemy of nearby) {
            if (!enemy || enemy.IsNull() || enemy === target || !enemy.IsAlive()) continue;
            ApplyDamage({ victim: enemy, attacker: parent, damage: splashDmg, damage_type: DamageTypes.PHYSICAL });
            total += splashDmg;
        }
        const heal = total * (v.healPct / 100);
        if (heal > 0 && parent.IsAlive()) parent.Heal(heal, undefined);
        EmitSoundOn("Hero_Juggernaut.BladeDance", parent);
    }
}

/** 闪避后的短暂减伤（纯保护，不扣属性）。 */
@registerModifier()
export class modifier_rogue_dash_guard extends BaseModifier {
    IsHidden(): boolean { return true; }
    IsPurgable(): boolean { return false; }
    DeclareFunctions(): ModifierFunction[] { return [ModifierFunction.INCOMING_DAMAGE_PERCENTAGE]; }
    GetModifierIncomingDamage_Percentage(_event: ModifierAttackEvent): number { return -60; }
}

// ---------------------------------------------------------------------------
// Session 60: Phantom Assassin (幻影刺客) — four pure-positive style uniques
// ---------------------------------------------------------------------------

/**
 * 撒币飞刀：每 N 秒自动朝最近的至多 K 个敌人投掷窒息匕首，
 * 每把造成攻击力%物理伤害，命中掉金币。纯正面。
 */
@registerModifier()
export class modifier_rogue_u_pa_dagger extends BaseModifier {
    IsHidden(): boolean { return true; }
    IsPurgable(): boolean { return false; }
    OnCreated(): void {
        if (!IsServer()) return;
        const lvl = Math.max(1, this.GetStackCount());
        const v = upgradeNumbers("unique_pa_dagger", lvl);
        this.StartIntervalThink(v.interval);
    }
    OnIntervalThink(): void {
        if (!IsServer()) return;
        const parent = this.GetParent();
        if (!parent || parent.IsNull() || !parent.IsAlive()) return;
        if (isDraftPaused()) return;
        const lvl = Math.max(1, this.GetStackCount());
        const v = upgradeNumbers("unique_pa_dagger", lvl);
        const enemies = FindUnitsInRadius(
            parent.GetTeamNumber(),
            parent.GetAbsOrigin(),
            undefined,
            v.range,
            UnitTargetTeam.ENEMY,
            UnitTargetType.BASIC | UnitTargetType.HERO,
            UnitTargetFlags.NONE,
            FindOrder.CLOSEST,
            false,
        );
        if (enemies.length === 0) return;
        const avg = parent.GetAverageTrueAttackDamage(undefined);
        const dmg = scaleProcDamage(parent, avg * (v.atkPct / 100));
        if (dmg <= 0) return;
        const maxHits = Math.min(Math.floor(v.daggers), enemies.length);
        let hits = 0;
        for (let i = 0; i < maxHits; i++) {
            const enemy = enemies[i];
            if (!enemy || enemy.IsNull() || !enemy.IsAlive()) continue;
            ApplyDamage({
                victim: enemy,
                attacker: parent,
                damage: dmg,
                damage_type: DamageTypes.PHYSICAL,
            });
            hits += 1;
            const fx = ParticleManager.CreateParticle(
                "particles/units/heroes/hero_phantom_assassin/phantom_assassin_stifling_dagger.vpcf",
                ParticleAttachment.ABSORIGIN_FOLLOW,
                enemy,
            );
            Timers.CreateTimer(0.6, () => {
                ParticleManager.DestroyParticle(fx, false);
                ParticleManager.ReleaseParticleIndex(fx);
            });
        }
        if (hits > 0) {
            const goldGain = hits * Math.floor(v.goldPerHit);
            if (goldGain > 0) (parent as CDOTA_BaseNPC_Hero).ModifyGold(goldGain, false, ModifyGoldReason.UNSPECIFIED);
            EmitSoundOn("Hero_PhantomAssassin.StiflingDagger", parent);
        }
    }
}

/** 暗影突袭的攻速增益（纯正面）。 */
@registerModifier()
export class modifier_rogue_pa_ambush_buff extends BaseModifier {
    IsHidden(): boolean { return true; }
    IsPurgable(): boolean { return false; }
    DeclareFunctions(): ModifierFunction[] { return [ModifierFunction.ATTACKSPEED_BONUS_CONSTANT]; }
    GetModifierAttackSpeedBonus_Constant(): number {
        const lvl = Math.max(1, this.GetStackCount());
        return upgradeNumbers("unique_pa_ambush", lvl).asBonus;
    }
}

/**
 * 暗影突袭：每 N 次普攻瞬移到范围内最远的敌人身边并造成一次强化突袭，
 * 随后获得攻击速度；突袭击杀目标会立刻刷新计数。纯正面。
 */
@registerModifier()
export class modifier_rogue_u_pa_ambush extends BaseModifier {
    private attacks = 0;
    IsHidden(): boolean { return true; }
    IsPurgable(): boolean { return false; }
    DeclareFunctions(): ModifierFunction[] { return [ModifierFunction.ON_ATTACK_LANDED]; }
    OnAttackLanded(event: ModifierAttackEvent): void {
        if (!IsServer()) return;
        const parent = this.GetParent();
        if (event.attacker !== parent) return;
        if (isSplitArrow()) return;
        this.attacks += 1;
        const lvl = Math.max(1, this.GetStackCount());
        const v = upgradeNumbers("unique_pa_ambush", lvl);
        if (this.attacks % Math.max(1, Math.floor(v.interval)) !== 0) return;

        const enemies = FindUnitsInRadius(
            parent.GetTeamNumber(),
            parent.GetAbsOrigin(),
            undefined,
            v.range,
            UnitTargetTeam.ENEMY,
            UnitTargetType.BASIC | UnitTargetType.HERO,
            UnitTargetFlags.NONE,
            FindOrder.FARTHEST,
            false,
        );
        let target: CDOTA_BaseNPC | undefined = undefined;
        for (const enemy of enemies) {
            if (enemy && !enemy.IsNull() && enemy.IsAlive()) { target = enemy; break; }
        }
        if (target === undefined) return;

        FindClearSpaceForUnit(parent, target.GetAbsOrigin(), true);
        const strike = scaleProcDamage(parent, attackDamageFor(event.damage) * (v.atkPct / 100));
        if (strike > 0 && target.IsAlive()) {
            ApplyDamage({ victim: target, attacker: parent, damage: strike, damage_type: DamageTypes.PHYSICAL });
        }
        EmitSoundOn("Hero_PhantomAssassin.PhantomStrike", parent);
        const fx = ParticleManager.CreateParticle(
            "particles/units/heroes/hero_phantom_assassin/phantom_assassin_phantom_strike.vpcf",
            ParticleAttachment.ABSORIGIN_FOLLOW,
            target,
        );
        Timers.CreateTimer(0.7, () => {
            ParticleManager.DestroyParticle(fx, false);
            ParticleManager.ReleaseParticleIndex(fx);
        });

        parent.RemoveModifierByName("modifier_rogue_pa_ambush_buff");
        const buff = parent.AddNewModifier(parent, undefined, "modifier_rogue_pa_ambush_buff", { duration: v.asDuration });
        if (buff !== undefined) buff.SetStackCount(lvl);
        if (parent.IsHero()) parent.CalculateStatBonus(true);
        if (!target.IsAlive()) this.attacks = 0;
    }
}

/**
 * 魅影硬刚：闪避 + 最大生命，并周期性横扫周围敌人、按造成伤害回血。
 * 纯正面，不降低任何属性。
 */
@registerModifier()
export class modifier_rogue_u_pa_brawl extends BaseModifier {
    IsHidden(): boolean { return true; }
    IsPurgable(): boolean { return false; }
    DeclareFunctions(): ModifierFunction[] {
        return [
            ModifierFunction.EVASION_CONSTANT,
            ModifierFunction.HEALTH_BONUS,
        ];
    }
    GetModifierEvasion_Constant(_event: ModifierAttackEvent): number {
        const lvl = Math.max(1, this.GetStackCount());
        return upgradeNumbers("unique_pa_brawl", lvl).evasionPct;
    }
    GetModifierHealthBonus(): number {
        const lvl = Math.max(1, this.GetStackCount());
        return upgradeNumbers("unique_pa_brawl", lvl).hpBonus;
    }
    OnCreated(): void {
        if (!IsServer()) return;
        const lvl = Math.max(1, this.GetStackCount());
        this.StartIntervalThink(upgradeNumbers("unique_pa_brawl", lvl).interval);
    }
    OnIntervalThink(): void {
        if (!IsServer()) return;
        const parent = this.GetParent();
        if (!parent || parent.IsNull() || !parent.IsAlive()) return;
        if (isDraftPaused()) return;
        const lvl = Math.max(1, this.GetStackCount());
        const v = upgradeNumbers("unique_pa_brawl", lvl);
        const avg = parent.GetAverageTrueAttackDamage(undefined);
        const dmg = scaleProcDamage(parent, avg * (v.atkPct / 100));
        if (dmg <= 0) return;
        const enemies = FindUnitsInRadius(
            parent.GetTeamNumber(),
            parent.GetAbsOrigin(),
            undefined,
            v.radius,
            UnitTargetTeam.ENEMY,
            UnitTargetType.BASIC | UnitTargetType.HERO,
            UnitTargetFlags.NONE,
            FindOrder.ANY,
            false,
        );
        let total = 0;
        for (const enemy of enemies) {
            if (!enemy || enemy.IsNull() || !enemy.IsAlive()) continue;
            ApplyDamage({ victim: enemy, attacker: parent, damage: dmg, damage_type: DamageTypes.PHYSICAL });
            total += dmg;
        }
        if (total > 0) {
            const heal = total * (v.healPct / 100);
            if (heal > 0 && parent.IsAlive()) parent.Heal(heal, undefined);
            const fx = ParticleManager.CreateParticle(
                "particles/units/heroes/hero_phantom_assassin/phantom_assassin_blur.vpcf",
                ParticleAttachment.ABSORIGIN_FOLLOW,
                parent,
            );
            Timers.CreateTimer(0.4, () => {
                ParticleManager.DestroyParticle(fx, false);
                ParticleManager.ReleaseParticleIndex(fx);
            });
        }
    }
}

/**
 * 玻璃大炮：所有伤害 +%，攻击速度 +，每 N 次普攻额外造成一次带溅射的炮击。
 * 刻意做成 100% 纯增益：脆弱感只来自“没有投入任何生存资源”的机会成本，
 * 绝不给玩家挂受伤加深 / 减血 / 减防之类的负面词条。
 */
@registerModifier()
export class modifier_rogue_u_pa_glass extends BaseModifier {
    private attacks = 0;
    IsHidden(): boolean { return true; }
    IsPurgable(): boolean { return false; }
    DeclareFunctions(): ModifierFunction[] {
        return [
            ModifierFunction.DAMAGEOUTGOING_PERCENTAGE,
            ModifierFunction.ATTACKSPEED_BONUS_CONSTANT,
            ModifierFunction.ON_ATTACK_LANDED,
        ];
    }
    GetModifierDamageOutgoing_Percentage(_event: ModifierAttackEvent): number {
        const lvl = Math.max(1, this.GetStackCount());
        return upgradeNumbers("unique_pa_glass", lvl).dmgPct;
    }
    GetModifierAttackSpeedBonus_Constant(): number {
        const lvl = Math.max(1, this.GetStackCount());
        return upgradeNumbers("unique_pa_glass", lvl).asBonus;
    }
    OnAttackLanded(event: ModifierAttackEvent): void {
        if (!IsServer()) return;
        const parent = this.GetParent();
        if (event.attacker !== parent) return;
        if (isSplitArrow()) return;
        const target = event.target;
        if (!target || target.IsNull()) return;
        this.attacks += 1;
        const lvl = Math.max(1, this.GetStackCount());
        const v = upgradeNumbers("unique_pa_glass", lvl);
        if (this.attacks % Math.max(1, Math.floor(v.interval)) !== 0) return;
        const cannonDmg = scaleProcDamage(parent, attackDamageFor(event.damage) * (v.procPct / 100));
        if (cannonDmg <= 0) return;
        if (target.IsAlive()) {
            ApplyDamage({ victim: target, attacker: parent, damage: cannonDmg, damage_type: DamageTypes.PHYSICAL });
        }
        const nearby = FindUnitsInRadius(
            parent.GetTeamNumber(),
            target.GetAbsOrigin(),
            undefined,
            v.radius,
            UnitTargetTeam.ENEMY,
            UnitTargetType.BASIC | UnitTargetType.HERO,
            UnitTargetFlags.NONE,
            FindOrder.ANY,
            false,
        );
        const splash = cannonDmg * (v.splashPct / 100);
        for (const enemy of nearby) {
            if (!enemy || enemy.IsNull() || enemy === target || !enemy.IsAlive()) continue;
            ApplyDamage({ victim: enemy, attacker: parent, damage: splash, damage_type: DamageTypes.PHYSICAL });
        }
        EmitSoundOn("Hero_PhantomAssassin.CoupDeGrace", parent);
        const fx = ParticleManager.CreateParticle(
            "particles/units/heroes/hero_phantom_assassin/phantom_assassin_coup_de_grace.vpcf",
            ParticleAttachment.ABSORIGIN_FOLLOW,
            target,
        );
        Timers.CreateTimer(0.6, () => {
            ParticleManager.DestroyParticle(fx, false);
            ParticleManager.ReleaseParticleIndex(fx);
        });
    }
}

// ---------------------------------------------------------------------------
// Boss relic permanents (stack count = number of times picked)
// ---------------------------------------------------------------------------

@registerModifier()
export class modifier_rogue_relic_attack extends BaseModifier {
    IsHidden(): boolean { return true; }
    DeclareFunctions(): ModifierFunction[] { return [ModifierFunction.PREATTACK_BONUS_DAMAGE]; }
    GetModifierPreAttack_BonusDamage(): number { return this.GetStackCount() * 40; }
}

@registerModifier()
export class modifier_rogue_relic_attackspeed extends BaseModifier {
    IsHidden(): boolean { return true; }
    DeclareFunctions(): ModifierFunction[] { return [ModifierFunction.ATTACKSPEED_BONUS_CONSTANT]; }
    GetModifierAttackSpeedBonus_Constant(): number { return this.GetStackCount() * 30; }
}

@registerModifier()
export class modifier_rogue_relic_health extends BaseModifier {
    IsHidden(): boolean { return true; }
    DeclareFunctions(): ModifierFunction[] { return [ModifierFunction.HEALTH_BONUS]; }
    GetModifierHealthBonus(): number { return this.GetStackCount() * 300; }
}

@registerModifier()
export class modifier_rogue_relic_regen extends BaseModifier {
    IsHidden(): boolean { return true; }
    DeclareFunctions(): ModifierFunction[] { return [ModifierFunction.HEALTH_REGEN_CONSTANT]; }
    GetModifierHealthRegenConstant(): number { return this.GetStackCount() * 6; }
}

@registerModifier()
export class modifier_rogue_relic_armor extends BaseModifier {
    IsHidden(): boolean { return true; }
    DeclareFunctions(): ModifierFunction[] { return [ModifierFunction.PHYSICAL_ARMOR_BONUS]; }
    GetModifierPhysicalArmorBonus(): number { return this.GetStackCount() * 5; }
}

// ---------------------------------------------------------------------------
// Attribute potions: each stack = one potion drunk → +2 to that attribute.
// ---------------------------------------------------------------------------

@registerModifier()
export class modifier_rogue_attr_str extends BaseModifier {
    IsHidden(): boolean { return true; }
    DeclareFunctions(): ModifierFunction[] { return [ModifierFunction.STATS_STRENGTH_BONUS]; }
    GetModifierBonusStats_Strength(): number { return this.GetStackCount() * 2; }
}

@registerModifier()
export class modifier_rogue_attr_agi extends BaseModifier {
    IsHidden(): boolean { return true; }
    DeclareFunctions(): ModifierFunction[] { return [ModifierFunction.STATS_AGILITY_BONUS]; }
    GetModifierBonusStats_Agility(): number { return this.GetStackCount() * 2; }
}

@registerModifier()
export class modifier_rogue_attr_int extends BaseModifier {
    IsHidden(): boolean { return true; }
    DeclareFunctions(): ModifierFunction[] { return [ModifierFunction.STATS_INTELLECT_BONUS]; }
    GetModifierBonusStats_Intellect(): number { return this.GetStackCount() * 2; }
}

// ---------------------------------------------------------------------------
// 「范围处决」：标记型 modifier（是否存在 = 是否已选该强化）。
// 被动暗杀在 modifier_rogue_u_assassinate 里直接检查它；
// 自带技能【暗杀】的 AOE 通过 GameMode 的 entity_hurt 事件触发。
// ---------------------------------------------------------------------------

@registerModifier()
export class modifier_rogue_assassinate_aoe extends BaseModifier {
    IsHidden(): boolean { return true; }
}

// ---------------------------------------------------------------------------
// 满级进化的"破上限"标记 modifier（单独一个，避免把 IGNORE_* 挂在
// 主属性 modifier 上 — 玩家反馈主加成不生效）。
// ---------------------------------------------------------------------------

@registerModifier()
export class modifier_rogue_as_uncap extends BaseModifier {
    IsHidden(): boolean { return true; }
    DeclareFunctions(): ModifierFunction[] { return [ModifierFunction.IGNORE_ATTACKSPEED_LIMIT]; }
    GetModifierAttackSpeed_Limit(): number { return 1; }
}

@registerModifier()
export class modifier_rogue_ms_uncap extends BaseModifier {
    IsHidden(): boolean { return true; }
    DeclareFunctions(): ModifierFunction[] { return [ModifierFunction.IGNORE_MOVESPEED_LIMIT]; }
    GetModifierIgnoreMovespeedLimit(): 0 | 1 { return 1; }
}

// ---------------------------------------------------------------------------
// Session 50 mechanic-first upgrades
// ---------------------------------------------------------------------------

/**
 * 连击专注: consecutive hits on the SAME target stack up to 8; each stack
 * adds extra damage. Switching target or >3s without a hit clears the stacks.
 * Only ordinary attacks stack (split-arrow extra attacks are ignored).
 */
@registerModifier()
export class modifier_rogue_focus extends BaseModifier {
    private lastTarget = -1;
    private lastHitTime = -100;
    private hits = 0;

    IsHidden(): boolean { return true; }
    DeclareFunctions(): ModifierFunction[] { return [ModifierFunction.ON_ATTACK_LANDED]; }

    OnAttackLanded(event: ModifierAttackEvent): void {
        if (!IsServer()) return;
        const parent = this.GetParent();
        if (event.attacker !== parent) return;
        if (isSplitArrow()) return;
        const target = event.target;
        if (!target || target.IsNull()) return;
        const v = upgradeNumbers("focus", this.GetStackCount());
        const now = GameRules.GetGameTime();
        const idx = target.GetEntityIndex();
        if (idx !== this.lastTarget || now - this.lastHitTime > v.window) this.hits = 0;
        this.lastTarget = idx;
        this.lastHitTime = now;
        this.hits = Math.min(this.hits + 1, v.maxStacks);
        if (target.IsAlive()) {
            const extra = scaleProcDamage(parent, attackDamageFor(event.damage) * (this.hits * v.perStackPct / 100));
            if (extra > 0) {
                ApplyDamage({
                    victim: target,
                    attacker: parent,
                    damage: extra,
                    damage_type: DamageTypes.PHYSICAL,
                });
            }
        }
    }

    /** Exposed for future HUD stack chip / debug dumps. */
    public GetFocusStacks(): number { return this.hits; }
}

/** 背水一战: below 40% life -> more attack speed and less incoming damage. */
@registerModifier()
export class modifier_rogue_last_stand extends BaseModifier {
    IsHidden(): boolean { return true; }
    DeclareFunctions(): ModifierFunction[] {
        return [ModifierFunction.INCOMING_DAMAGE_PERCENTAGE, ModifierFunction.ATTACKSPEED_BONUS_CONSTANT];
    }

    private isLow(): boolean {
        const p = this.GetParent();
        if (!p) return false;
        // Defensive: Dota can invoke stat callbacks while the modifier is
        // being attached/detached and GetParent() may transiently be invalid.
        const probe = p as unknown as { IsAlive?: () => boolean; IsNull?: () => boolean };
        if (probe.IsAlive === undefined || probe.IsNull === undefined) return false;
        if (probe.IsNull() || !probe.IsAlive()) return false;
        return p.GetHealth() / Math.max(1, p.GetMaxHealth()) < upgradeNumbers("last_stand", this.GetStackCount()).thresholdPct / 100;
    }

    GetModifierIncomingDamage_Percentage(_event: ModifierAttackEvent): number {
        if (!IsServer() || !this.isLow()) return 0;
        return -upgradeNumbers("last_stand", this.GetStackCount()).drPct;
    }

    GetModifierAttackSpeedBonus_Constant(): number {
        if (!this.isLow()) return 0;
        return upgradeNumbers("last_stand", this.GetStackCount()).asBonus;
    }
}

/**
 * 猎杀本能: quest upgrade (maxLevel 1). GameMode calls OnRogueKill() for every
 * kill credited to the hero. Progress is shown live in the build panel.
 */
@registerModifier()
export class modifier_rogue_hunter_quest extends BaseModifier {
    private questKills = 0;
    private completed = false;

    IsHidden(): boolean { return true; }
    DeclareFunctions(): ModifierFunction[] {
        return [ModifierFunction.PREATTACK_BONUS_DAMAGE, ModifierFunction.ATTACKSPEED_BONUS_CONSTANT];
    }

    GetModifierPreAttack_BonusDamage(): number {
        return this.completed ? upgradeNumbers("hunter_quest", 1).rewardDamage : 0;
    }

    GetModifierAttackSpeedBonus_Constant(): number {
        return this.completed ? upgradeNumbers("hunter_quest", 1).rewardAttackSpeed : 0;
    }

    public OnRogueKill(): void {
        if (!IsServer() || this.completed) return;
        this.questKills += 1;
        const v = upgradeNumbers("hunter_quest", 1);
        if (this.questKills >= v.questTarget) {
            this.completed = true;
            const parent = this.GetParent();
            if (parent && parent.IsAlive()) parent.Heal(parent.GetMaxHealth() * v.rewardHealPct / 100, undefined);
            print("[roguelike] quest complete: hunter_quest");
        }
    }

    public GetQuestProgress(): number { return this.questKills; }
    public GetQuestTarget(): number { return upgradeNumbers("hunter_quest", 1).questTarget; }
    public IsQuestComplete(): boolean { return this.completed; }
}

/** 触发专精: marker; scaleProcDamage() reads its stack count. */
@registerModifier()
export class modifier_rogue_proc_mastery extends BaseModifier {
    IsHidden(): boolean { return true; }
}

/** 暴击转化: marker read by modifier_rogue_crit's critical strike callback. */
@registerModifier()
export class modifier_rogue_crit_convert extends BaseModifier {
    IsHidden(): boolean { return true; }
}

/**
 * 本局环境词条 (one per run). Its numeric params are read from the
 * RunOmenDef table passed as AddNewModifier params. All fields default to 0
 * so stats not used by the current omen contribute nothing.
 */
@registerModifier()
export class modifier_rogue_omen extends BaseModifier {
    private attackSpeed = 0;
    private moveSpeed = 0;
    private attackRange = 0;
    private armor = 0;
    private regen = 0;
    private attackDamage = 0;
    private damageOutPct = 0;
    private incomingPct = 0;
    private lifestealPct = 0;

    IsHidden(): boolean { return true; }

    OnCreated(params: Record<string, number>): void {
        if (!params) return;
        this.attackSpeed = params.attackSpeed ?? 0;
        this.moveSpeed = params.moveSpeed ?? 0;
        this.attackRange = params.attackRange ?? 0;
        this.armor = params.armor ?? 0;
        this.regen = params.regen ?? 0;
        this.attackDamage = params.attackDamage ?? 0;
        this.damageOutPct = params.damageOutPct ?? 0;
        this.incomingPct = params.incomingPct ?? 0;
        this.lifestealPct = params.lifestealPct ?? 0;
    }

    DeclareFunctions(): ModifierFunction[] {
        return [
            ModifierFunction.ATTACKSPEED_BONUS_CONSTANT,
            ModifierFunction.MOVESPEED_BONUS_CONSTANT,
            ModifierFunction.ATTACK_RANGE_BONUS,
            ModifierFunction.PHYSICAL_ARMOR_BONUS,
            ModifierFunction.HEALTH_REGEN_CONSTANT,
            ModifierFunction.PREATTACK_BONUS_DAMAGE,
            ModifierFunction.TOTALDAMAGEOUTGOING_PERCENTAGE,
            ModifierFunction.INCOMING_DAMAGE_PERCENTAGE,
            ModifierFunction.ON_ATTACK_LANDED,
        ];
    }

    GetModifierAttackSpeedBonus_Constant(): number { return this.attackSpeed; }
    GetModifierMoveSpeedBonus_Constant(): number { return this.moveSpeed; }
    GetModifierAttackRangeBonus(): number { return this.attackRange; }
    GetModifierPhysicalArmorBonus(): number { return this.armor; }
    GetModifierHealthRegenConstant(): number { return this.regen; }
    GetModifierPreAttack_BonusDamage(): number { return this.attackDamage; }
    GetModifierTotalDamageOutgoing_Percentage(_event: ModifierAttackEvent): number { return this.damageOutPct; }
    GetModifierIncomingDamage_Percentage(_event: ModifierAttackEvent): number { return this.incomingPct; }

    OnAttackLanded(event: ModifierAttackEvent): void {
        if (!IsServer() || this.lifestealPct <= 0) return;
        const p = this.GetParent();
        if (event.attacker !== p) return;
        const heal = attackDamageFor(event.damage) * this.lifestealPct / 100;
        if (heal > 0 && p.IsAlive()) p.Heal(heal, undefined);
    }
}

// ---------------------------------------------------------------------------
// Custom shop items (item_rogue_flame_cloak / giant_ring / mjolnir_true / bless_box)
// 定义在 items/rogue_custom_items.ts，但 @registerModifier 必须放在本文件
// （safe_debug 在无 debug 库的游廊环境里把 modifier 源文件统一伪装成
// modifiers/rogue_modifiers.lua）。
// ---------------------------------------------------------------------------

@registerModifier()
export class modifier_rogue_item_flame_cloak extends BaseModifier {
    IsHidden(): boolean { return true; }
    IsDebuff(): boolean { return false; }
    IsPurgable(): boolean { return false; }
    DeclareFunctions(): ModifierFunction[] {
        return [ModifierFunction.HEALTH_BONUS, ModifierFunction.PHYSICAL_ARMOR_BONUS];
    }
    GetModifierHealthBonus(): number { return 200; }
    GetModifierPhysicalArmorBonus(): number { return 5; }
    OnCreated(): void {
        if (IsServer()) this.StartIntervalThink(1.0);
    }
    OnIntervalThink(): void {
        if (!IsServer()) return;
        const parent = this.GetParent();
        if (!parent || parent.IsNull() || !parent.IsAlive()) return;
        const enemies = FindUnitsInRadius(
            parent.GetTeamNumber(),
            parent.GetAbsOrigin(),
            undefined,
            450,
            UnitTargetTeam.ENEMY,
            UnitTargetType.BASIC | UnitTargetType.HERO,
            UnitTargetFlags.NONE,
            FindOrder.ANY,
            false,
        );
        const dmg = 30 + parent.GetMaxHealth() * 0.015;
        for (const enemy of enemies) {
            if (!enemy || enemy.IsNull() || !enemy.IsAlive()) continue;
            ApplyDamage({ victim: enemy, attacker: parent, damage: dmg, damage_type: DamageTypes.MAGICAL });
        }
    }
}

@registerModifier()
export class modifier_rogue_item_giant_ring extends BaseModifier {
    IsHidden(): boolean { return false; }
    IsBuff(): boolean { return true; }
    IsDebuff(): boolean { return false; }
    IsPurgable(): boolean { return false; }
    DeclareFunctions(): ModifierFunction[] {
        return [
            ModifierFunction.EXTRA_HEALTH_PERCENTAGE,
            ModifierFunction.PREATTACK_BONUS_DAMAGE,
            ModifierFunction.PHYSICAL_ARMOR_BONUS,
        ];
    }
    GetModifierExtraHealthPercentage(): number { return 40; }
    GetModifierPreAttack_BonusDamage(): number { return 30; }
    GetModifierPhysicalArmorBonus(): number { return 8; }
    OnCreated(): void {
        if (!IsServer()) return;
        Timers.CreateTimer(0.05, () => {
            const parent = this.GetParent();
            if (parent && !parent.IsNull() && parent.IsAlive()) {
                parent.Heal(parent.GetMaxHealth() * 0.3, undefined);
            }
        });
    }
}

@registerModifier()
export class modifier_rogue_item_mjolnir_true extends BaseModifier {
    IsHidden(): boolean { return true; }
    IsDebuff(): boolean { return false; }
    IsPurgable(): boolean { return false; }
    DeclareFunctions(): ModifierFunction[] {
        return [
            ModifierFunction.PREATTACK_BONUS_DAMAGE,
            ModifierFunction.ATTACKSPEED_BONUS_CONSTANT,
            ModifierFunction.ON_ATTACK_LANDED,
        ];
    }
    GetModifierPreAttack_BonusDamage(): number { return 35; }
    GetModifierAttackSpeedBonus_Constant(): number { return 35; }
    OnAttackLanded(event: ModifierAttackEvent): void {
        if (!IsServer()) return;
        const parent = this.GetParent();
        if (!parent || parent.IsNull() || event.attacker !== parent) return;
        if (RandomInt(1, 100) > 25) return;
        const target = event.target;
        if (!target || target.IsNull()) return;
        const origin = target.GetAbsOrigin();
        const enemies = FindUnitsInRadius(
            parent.GetTeamNumber(),
            origin,
            undefined,
            600,
            UnitTargetTeam.ENEMY,
            UnitTargetType.BASIC | UnitTargetType.HERO,
            UnitTargetFlags.NONE,
            FindOrder.CLOSEST,
            false,
        );
        const heroOrigin = parent.GetAbsOrigin();
        let hits = 0;
        let from = heroOrigin;
        let fxDone = false;
        for (const enemy of enemies) {
            if (enemy === target) continue;
            if (hits >= 4) break;
            if (!enemy || enemy.IsNull() || !enemy.IsAlive()) continue;
            hits += 1;
            const to = enemy.GetAbsOrigin();
            this.zap(from, to);
            fxDone = true;
            ApplyDamage({ victim: enemy, attacker: parent, damage: 110, damage_type: DamageTypes.MAGICAL });
            from = to;
        }
        if (hits === 0 && target.IsAlive()) {
            this.zap(heroOrigin, origin);
            ApplyDamage({ victim: target, attacker: parent, damage: 110, damage_type: DamageTypes.MAGICAL });
        }
        if (fxDone) print(`[roguelike] mjolnir_true chain -> ${hits} targets`);
    }
    private zap(from: Vector, to: Vector): void {
        const fx = ParticleManager.CreateParticle(
            "particles/items_fx/chain_lightning.vpcf",
            ParticleAttachment.WORLDORIGIN,
            undefined,
        );
        ParticleManager.SetParticleControl(fx, 0, Vector(from.x, from.y, from.z + 40));
        ParticleManager.SetParticleControl(fx, 1, Vector(to.x, to.y, to.z + 40));
        Timers.CreateTimer(0.6, () => {
            ParticleManager.DestroyParticle(fx, false);
            ParticleManager.ReleaseParticleIndex(fx);
        });
    }
}

// ---------------------------------------------------------------------------
// Session 66: 神话进阶装备（物品与配方见 roguelike/recipes.ts）
// 四件神装都是纯正面被动，由配方合成获得，不进入随机货架池。
// ---------------------------------------------------------------------------

/** 复用已 precache 的狙击手爆炸粒子做一次小型命中反馈。 */
function popItemExplosionFx(target: CDOTA_BaseNPC): void {
    if (!target || target.IsNull()) return;
    const fx = ParticleManager.CreateParticle(
        "particles/units/heroes/hero_sniper/sniper_base_attack_explosion.vpcf",
        ParticleAttachment.ABSORIGIN_FOLLOW,
        target,
    );
    Timers.CreateTimer(0.75, () => {
        ParticleManager.DestroyParticle(fx, false);
        ParticleManager.ReleaseParticleIndex(fx);
    });
}

@registerModifier()
export class modifier_rogue_item_trident extends BaseModifier {
    private attacks = 0;

    IsHidden(): boolean { return true; }
    IsDebuff(): boolean { return false; }
    IsPurgable(): boolean { return false; }
    DeclareFunctions(): ModifierFunction[] {
        return [
            ModifierFunction.STATS_STRENGTH_BONUS,
            ModifierFunction.STATS_AGILITY_BONUS,
            ModifierFunction.STATS_INTELLECT_BONUS,
            ModifierFunction.ATTACKSPEED_BONUS_CONSTANT,
            ModifierFunction.MOVESPEED_BONUS_PERCENTAGE,
            ModifierFunction.SPELL_AMPLIFY_PERCENTAGE,
            ModifierFunction.ON_ATTACK_LANDED,
        ];
    }
    GetModifierBonusStats_Strength(): number { return 20; }
    GetModifierBonusStats_Agility(): number { return 20; }
    GetModifierBonusStats_Intellect(): number { return 20; }
    GetModifierAttackSpeedBonus_Constant(): number { return 35; }
    GetModifierMoveSpeedBonus_Percentage(): number { return 12; }
    GetModifierSpellAmplify_Percentage(_event: ModifierAttackEvent): number { return 25; }
    OnAttackLanded(event: ModifierAttackEvent): void {
        if (!IsServer() || isSplitArrow()) return;
        const parent = this.GetParent();
        if (!parent || parent.IsNull() || event.attacker !== parent) return;
        this.attacks += 1;
        if (this.attacks < 5) return;
        this.attacks = 0;
        const target = event.target;
        if (!target || target.IsNull()) return;
        const enemies = FindUnitsInRadius(
            parent.GetTeamNumber(),
            target.GetAbsOrigin(),
            undefined,
            500,
            UnitTargetTeam.ENEMY,
            UnitTargetType.BASIC | UnitTargetType.HERO,
            UnitTargetFlags.NONE,
            FindOrder.ANY,
            false,
        );
        let hits = 0;
        for (const enemy of enemies) {
            if (!enemy || enemy.IsNull() || !enemy.IsAlive()) continue;
            hits += 1;
            ApplyDamage({
                victim: enemy,
                attacker: parent,
                damage: scaleProcDamage(parent, 300),
                damage_type: DamageTypes.PHYSICAL,
            });
            ApplyDamage({
                victim: enemy,
                attacker: parent,
                damage: scaleProcDamage(parent, 300),
                damage_type: DamageTypes.MAGICAL,
            });
        }
        if (hits > 0) {
            popItemExplosionFx(target);
            EmitSoundOn("Hero_PhantomAssassin.CoupDeGrace", parent);
        }
    }
}

@registerModifier()
export class modifier_rogue_item_sun_radiance extends BaseModifier {
    private ticks = 0;
    private eclipseTicks = 0;

    IsHidden(): boolean { return true; }
    IsDebuff(): boolean { return false; }
    IsPurgable(): boolean { return false; }
    DeclareFunctions(): ModifierFunction[] {
        return [ModifierFunction.PREATTACK_BONUS_DAMAGE, ModifierFunction.EVASION_CONSTANT];
    }
    GetModifierPreAttack_BonusDamage(): number { return 100; }
    GetModifierEvasion_Constant(_event: ModifierAttackEvent): number { return 20; }
    OnCreated(): void {
        if (IsServer()) this.StartIntervalThink(1.0);
    }
    OnIntervalThink(): void {
        if (!IsServer()) return;
        const parent = this.GetParent();
        if (!parent || parent.IsNull() || !parent.IsAlive()) return;
        const eclipse = this.eclipseTicks > 0;
        const enemies = FindUnitsInRadius(
            parent.GetTeamNumber(),
            parent.GetAbsOrigin(),
            undefined,
            900,
            UnitTargetTeam.ENEMY,
            UnitTargetType.BASIC | UnitTargetType.HERO,
            UnitTargetFlags.NONE,
            FindOrder.ANY,
            false,
        );
        const dmg = eclipse ? 200 : 100;
        for (const enemy of enemies) {
            if (!enemy || enemy.IsNull() || !enemy.IsAlive()) continue;
            ApplyDamage({ victim: enemy, attacker: parent, damage: dmg, damage_type: DamageTypes.MAGICAL });
        }
        if (eclipse) {
            parent.Heal(parent.GetMaxHealth() * 0.02, undefined);
            this.eclipseTicks -= 1;
        }
        this.ticks += 1;
        if (this.ticks >= 8) {
            this.ticks = 0;
            this.eclipseTicks = 3;
            popItemExplosionFx(parent);
        }
    }
}

@registerModifier()
export class modifier_rogue_item_blood_fury extends BaseModifier {
    private attacks = 0;

    IsHidden(): boolean { return true; }
    IsDebuff(): boolean { return false; }
    IsPurgable(): boolean { return false; }
    DeclareFunctions(): ModifierFunction[] {
        return [
            ModifierFunction.PREATTACK_BONUS_DAMAGE,
            ModifierFunction.HEALTH_REGEN_CONSTANT,
            ModifierFunction.ON_ATTACK_LANDED,
        ];
    }
    GetModifierPreAttack_BonusDamage(): number { return 85; }
    GetModifierHealthRegenConstant(): number { return 15; }
    OnAttackLanded(event: ModifierAttackEvent): void {
        if (!IsServer() || isSplitArrow()) return;
        const parent = this.GetParent();
        if (!parent || parent.IsNull() || event.attacker !== parent) return;
        const target = event.target;
        if (!target || target.IsNull()) return;
        const origin = target.GetAbsOrigin();

        // 普攻顺劈：目标周围 800 范围 85% 物理伤害（主目标不重复结算）。
        const cleave = attackDamageFor(event.damage) * 0.85;
        if (cleave > 0) {
            const enemies = FindUnitsInRadius(
                parent.GetTeamNumber(),
                origin,
                undefined,
                800,
                UnitTargetTeam.ENEMY,
                UnitTargetType.BASIC | UnitTargetType.HERO,
                UnitTargetFlags.NONE,
                FindOrder.ANY,
                false,
            );
            for (const enemy of enemies) {
                if (!enemy || enemy.IsNull() || !enemy.IsAlive() || enemy === target) continue;
                ApplyDamage({
                    victim: enemy,
                    attacker: parent,
                    damage: scaleProcDamage(parent, cleave),
                    damage_type: DamageTypes.PHYSICAL,
                });
            }
        }

        this.attacks += 1;
        if (this.attacks < 4) return;
        this.attacks = 0;
        const around = FindUnitsInRadius(
            parent.GetTeamNumber(),
            origin,
            undefined,
            650,
            UnitTargetTeam.ENEMY,
            UnitTargetType.BASIC | UnitTargetType.HERO,
            UnitTargetFlags.NONE,
            FindOrder.ANY,
            false,
        );
        for (const enemy of around) {
            if (!enemy || enemy.IsNull() || !enemy.IsAlive()) continue;
            ApplyDamage({
                victim: enemy,
                attacker: parent,
                damage: scaleProcDamage(parent, 180),
                damage_type: DamageTypes.PHYSICAL,
            });
        }
        if (parent.IsAlive()) parent.Heal(parent.GetMaxHealth() * 0.08, undefined);
        popItemExplosionFx(target);
        EmitSoundOn("Hero_Juggernaut.BladeFuryStart", parent);
    }
}

let lastStarCritTarget: number | undefined;
let lastStarCritTime = -100;

@registerModifier()
export class modifier_rogue_item_star_cannon extends BaseModifier {
    IsHidden(): boolean { return true; }
    IsDebuff(): boolean { return false; }
    IsPurgable(): boolean { return false; }
    DeclareFunctions(): ModifierFunction[] {
        return [
            ModifierFunction.PREATTACK_BONUS_DAMAGE,
            ModifierFunction.PREATTACK_CRITICALSTRIKE,
            ModifierFunction.ON_ATTACK_LANDED,
        ];
    }
    GetModifierPreAttack_BonusDamage(): number { return 120; }
    GetModifierPreAttack_CriticalStrike(event: ModifierAttackEvent): number {
        if (!IsServer() || isSplitArrow()) return 0;
        const parent = this.GetParent();
        if (!parent || parent.IsNull() || event.attacker !== parent) return 0;
        if (RandomInt(1, 100) > 35) return 0;
        const target = event.target;
        if (target && !target.IsNull()) {
            lastStarCritTarget = target.GetEntityIndex();
            lastStarCritTime = GameRules.GetGameTime();
            // 复用全局暴击反馈标记：伤害飘字也显示为暴击。
            lastCritTarget = lastStarCritTarget;
            lastCritTime = lastStarCritTime;
        }
        EmitSoundOn("Hero_Sniper.HeadShot", parent);
        return 3.5;
    }
    OnAttackLanded(event: ModifierAttackEvent): void {
        if (!IsServer() || isSplitArrow()) return;
        const parent = this.GetParent();
        if (!parent || parent.IsNull() || event.attacker !== parent) return;
        const target = event.target;
        if (!target || target.IsNull()) return;
        if (lastStarCritTarget === undefined || target.GetEntityIndex() !== lastStarCritTarget) return;
        if (GameRules.GetGameTime() - lastStarCritTime > 0.5) return;
        lastStarCritTarget = undefined;
        const splash = attackDamageFor(event.damage) * 0.6;
        if (splash <= 0) return;
        const enemies = FindUnitsInRadius(
            parent.GetTeamNumber(),
            target.GetAbsOrigin(),
            undefined,
            450,
            UnitTargetTeam.ENEMY,
            UnitTargetType.BASIC | UnitTargetType.HERO,
            UnitTargetFlags.NONE,
            FindOrder.ANY,
            false,
        );
        let hits = 0;
        for (const enemy of enemies) {
            if (!enemy || enemy.IsNull() || !enemy.IsAlive() || enemy === target) continue;
            hits += 1;
            ApplyDamage({
                victim: enemy,
                attacker: parent,
                damage: scaleProcDamage(parent, splash),
                damage_type: DamageTypes.PHYSICAL,
            });
        }
        if (hits > 0) popItemExplosionFx(target);
    }
}

// --- 福佑礼盒的永久小加成（可叠加，stack = 层数） ---------------------------

@registerModifier()
export class modifier_rogue_gift_attack extends BaseModifier {
    IsHidden(): boolean { return true; }
    DeclareFunctions(): ModifierFunction[] { return [ModifierFunction.PREATTACK_BONUS_DAMAGE]; }
    GetModifierPreAttack_BonusDamage(): number { return 20 * this.GetStackCount(); }
}

@registerModifier()
export class modifier_rogue_gift_speed extends BaseModifier {
    IsHidden(): boolean { return true; }
    DeclareFunctions(): ModifierFunction[] { return [ModifierFunction.ATTACKSPEED_BONUS_CONSTANT]; }
    GetModifierAttackSpeedBonus_Constant(): number { return 15 * this.GetStackCount(); }
}

@registerModifier()
export class modifier_rogue_gift_health extends BaseModifier {
    IsHidden(): boolean { return true; }
    DeclareFunctions(): ModifierFunction[] { return [ModifierFunction.HEALTH_BONUS]; }
    GetModifierHealthBonus(): number { return 200 * this.GetStackCount(); }
}

@registerModifier()
export class modifier_rogue_gift_armor extends BaseModifier {
    IsHidden(): boolean { return true; }
    DeclareFunctions(): ModifierFunction[] { return [ModifierFunction.PHYSICAL_ARMOR_BONUS]; }
    GetModifierPhysicalArmorBonus(): number { return 4 * this.GetStackCount(); }
}

@registerModifier()
export class modifier_rogue_gift_regen extends BaseModifier {
    IsHidden(): boolean { return true; }
    DeclareFunctions(): ModifierFunction[] { return [ModifierFunction.HEALTH_REGEN_CONSTANT]; }
    GetModifierHealthRegenConstant(): number { return 2 * this.GetStackCount(); }
}
