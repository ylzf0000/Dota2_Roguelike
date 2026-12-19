import { BaseModifier, registerModifier } from "../lib/dota_ts_adapter";

/** Reach this stack count (upgrade level) to trigger the evolved effect. */
const MAX_LEVEL = 5;

// ---------------------------------------------------------------------------
// Stat modifiers (stack count = upgrade level). Hidden so the buff bar stays clean.
// ---------------------------------------------------------------------------

@registerModifier()
export class modifier_rogue_damage extends BaseModifier {
    IsHidden(): boolean { return true; }
    DeclareFunctions(): ModifierFunction[] { return [ModifierFunction.PREATTACK_BONUS_DAMAGE]; }
    GetModifierPreAttack_BonusDamage(): number {
        const lvl = this.GetStackCount();
        return lvl * 12 + (lvl >= MAX_LEVEL ? 30 : 0);
    }
}

@registerModifier()
export class modifier_rogue_attackspeed extends BaseModifier {
    IsHidden(): boolean { return true; }
    DeclareFunctions(): ModifierFunction[] { return [ModifierFunction.ATTACKSPEED_BONUS_CONSTANT]; }
    GetModifierAttackSpeedBonus_Constant(): number {
        const lvl = this.GetStackCount();
        return lvl * 20 + (lvl >= MAX_LEVEL ? 40 : 0);
    }
}

@registerModifier()
export class modifier_rogue_movespeed extends BaseModifier {
    IsHidden(): boolean { return true; }
    DeclareFunctions(): ModifierFunction[] { return [ModifierFunction.MOVESPEED_BONUS_CONSTANT]; }
    GetModifierMoveSpeedBonus_Constant(): number {
        const lvl = this.GetStackCount();
        return lvl * 20 + (lvl >= MAX_LEVEL ? 40 : 0);
    }
}

@registerModifier()
export class modifier_rogue_health extends BaseModifier {
    IsHidden(): boolean { return true; }
    DeclareFunctions(): ModifierFunction[] {
        return [ModifierFunction.HEALTH_BONUS, ModifierFunction.HEALTH_REGEN_CONSTANT];
    }
    GetModifierHealthBonus(): number {
        return this.GetStackCount() * 120;
    }
    GetModifierHealthRegenConstant(): number {
        return this.GetStackCount() >= MAX_LEVEL ? 8 : 0;
    }
}

@registerModifier()
export class modifier_rogue_regen extends BaseModifier {
    IsHidden(): boolean { return true; }
    DeclareFunctions(): ModifierFunction[] { return [ModifierFunction.HEALTH_REGEN_CONSTANT]; }
    GetModifierHealthRegenConstant(): number {
        const lvl = this.GetStackCount();
        return lvl * 4 + (lvl >= MAX_LEVEL ? 5 : 0);
    }
}

@registerModifier()
export class modifier_rogue_armor extends BaseModifier {
    IsHidden(): boolean { return true; }
    DeclareFunctions(): ModifierFunction[] {
        return [ModifierFunction.PHYSICAL_ARMOR_BONUS, ModifierFunction.MAGICAL_RESISTANCE_BONUS];
    }
    GetModifierPhysicalArmorBonus(): number {
        const lvl = this.GetStackCount();
        return lvl * 3 + (lvl >= MAX_LEVEL ? 10 : 0);
    }
    GetModifierMagicalResistanceBonus(): number {
        return this.GetStackCount() >= MAX_LEVEL ? 15 : 0;
    }
}

@registerModifier()
export class modifier_rogue_range extends BaseModifier {
    IsHidden(): boolean { return true; }
    DeclareFunctions(): ModifierFunction[] { return [ModifierFunction.ATTACK_RANGE_BONUS]; }
    GetModifierAttackRangeBonus(): number {
        const lvl = this.GetStackCount();
        return lvl * 80 + (lvl >= MAX_LEVEL ? 150 : 0);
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
        ];
    }
    GetModifierPreAttack_BonusDamage(): number { return 15; }
    GetModifierPhysicalArmorBonus(): number { return 2; }
    GetModifierHealthRegenConstant(): number { return 3; }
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
        if (event.attacker !== this.GetParent()) return 0;
        const lvl = this.GetStackCount();
        if (lvl <= 0) return 0;
        if (RandomInt(1, 100) <= lvl * 8) {
            return lvl >= MAX_LEVEL ? 3 : 2;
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
        let heal = event.damage * (lvl * 0.05 + (lvl >= MAX_LEVEL ? 0.05 : 0));
        if (lvl >= MAX_LEVEL) heal += parent.GetMaxHealth() * 0.01;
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
        const radius = lvl >= MAX_LEVEL ? 400 : 250;
        const frac = lvl * 0.25 + (lvl >= MAX_LEVEL ? 0.15 : 0);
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
                damage: event.damage * frac,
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
        const evolved = lvl >= MAX_LEVEL;
        const jumps = evolved ? 4 : 2;
        const dmg = (60 + 35 * lvl) * (evolved ? 1.5 : 1);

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
                damage: dmg,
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
                damage: dmg,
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
        const duration = lvl >= MAX_LEVEL ? 5 : 3;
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
        const evolved = lvl >= MAX_LEVEL;
        const dps = 16 * lvl * (evolved ? 1.5 : 1);
        const caster = this.GetCaster();
        const attacker: CDOTA_BaseNPC = caster ?? parent;
        ApplyDamage({
            victim: parent,
            attacker,
            damage: dps * 0.5,
            damage_type: DamageTypes.MAGICAL,
        });
    }
}

// ---------------------------------------------------------------------------
// Enemy difficulty scaling (stack count = wave number, +2 for bosses).
// ---------------------------------------------------------------------------

@registerModifier()
export class modifier_rogue_creep extends BaseModifier {
    IsHidden(): boolean { return true; }
    DeclareFunctions(): ModifierFunction[] {
        return [
            ModifierFunction.EXTRA_HEALTH_PERCENTAGE,
            ModifierFunction.BASEDAMAGEOUTGOING_PERCENTAGE,
            ModifierFunction.MOVESPEED_BONUS_PERCENTAGE,
        ];
    }
    /** Creeps must be able to reach the hero to actually hit him. */
    GetModifierMoveSpeedBonus_Percentage(): number {
        return 25;
    }
    GetModifierExtraHealthPercentage(): number {
        const stack = this.GetStackCount();
        // Exponential scaling: wave 1 = 10% of base HP, ×1.18 per wave
        // (wave 10 ≈ 44%, wave 15 ≈ 100%, wave 20 ≈ 232%, wave 24 ≈ 450%, wave 30 ≈ 1220%).
        return Math.round((0.10 * Math.pow(1.18, stack - 1) - 1) * 100);
    }
    GetModifierBaseDamageOutgoing_Percentage(): number {
        const stack = this.GetStackCount();
        // 35% at wave 1, ×1.10 per wave (wave 10 ≈ 83%, wave 20 ≈ 214%, wave 24 ≈ 313%, wave 30 ≈ 553%).
        return Math.round((0.35 * Math.pow(1.10, stack - 1) - 1) * 100);
    }
    OnCreated(): void {
        if (!IsServer()) return;
        // Keep the scaled unit at full health when the max-health bonus lands.
        Timers.CreateTimer(0.05, () => {
            const parent = this.GetParent();
            if (parent && !parent.IsNull() && parent.IsAlive()) {
                parent.SetHealth(parent.GetMaxHealth());
            }
        });
    }
}

// ---------------------------------------------------------------------------
// Unique opening-draft modifiers (max level 1, only from the opening draft)
// ---------------------------------------------------------------------------

/**
 * Value of a native hero ability, for the passive procs:
 *  - ability learned (level > 0): its special value at that level
 *  - not learned: half of the level-1 value
 */
function abilityScaledValue(hero: CDOTA_BaseNPC_Hero, abilityName: string, key: string): number {
    const ability = hero.FindAbilityByName(abilityName);
    if (!ability) return 0;
    const lvl = ability.GetLevel();
    if (lvl > 0) return ability.GetLevelSpecialValueFor(key, lvl);
    return ability.GetLevelSpecialValueFor(key, 1) * 0.5;
}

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
    const fromPt = Vector(from.x, from.y, from.z + 80);
    const toPt = Vector(to.x, to.y, to.z + 60);
    for (const pName of [
        "particles/units/heroes/hero_sniper/sniper_assassinate.vpcf",
        "particles/units/heroes/hero_sniper/sniper_assassinate_line_b.vpcf",
        "particles/units/heroes/hero_sniper/sniper_assassinate_line_c.vpcf",
        "particles/units/heroes/hero_sniper/sniper_assassinate_light.vpcf",
        "particles/units/heroes/hero_sniper/sniper_assassinate_glow.vpcf", "particles/units/heroes/hero_sniper/sniper_assassinate_startpoint.vpcf", "particles/units/heroes/hero_sniper/sniper_assassinate_startpoint_light.vpcf", "particles/units/heroes/hero_sniper/sniper_assassinate_rings.vpcf",
    ]) {
        const fx = ParticleManager.CreateParticle(pName, ParticleAttachment.WORLDORIGIN, undefined);
        ParticleManager.SetParticleControl(fx, 0, fromPt);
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
        // Level (stack count): chance 20 + 3 per extra level, damage ×(1 + 0.2·(lv-1)), radius +8%/lv.
        const lvl = Math.max(1, this.GetStackCount());
        if (RandomInt(1, 100) > 20 + 3 * (lvl - 1)) return;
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
        // Numbers follow the hero's own native Shrapnel ability (learned level;
        // if not learned → half of the level-1 value).
        const hero = parent as CDOTA_BaseNPC_Hero;
        const dmg = abilityScaledValue(hero, "sniper_shrapnel", "shrapnel_damage") * (1 + 0.2 * (lvl - 1));
        const radius = (abilityScaledValue(hero, "sniper_shrapnel", "radius") || 400) * (1 + 0.08 * (lvl - 1));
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
                    ApplyDamage({ victim: enemy, attacker: parent, damage: dmg, damage_type: DamageTypes.PHYSICAL });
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
        // Level (stack count): chance 20 + 3 per extra level, damage ×(1 + 0.2·(lv-1)).
        const lvl = Math.max(1, this.GetStackCount());
        if (RandomInt(1, 100) > 25 + 3 * (lvl - 1)) return;
        const pos = target.GetAbsOrigin();
        const from = parent.GetAbsOrigin();
        // VISUAL: golden sniper line from Sniper to the victim + impact sparks.
        const line = ParticleManager.CreateParticle(
            "particles/units/heroes/hero_sniper/sniper_assassinate_line.vpcf",
            ParticleAttachment.WORLDORIGIN,
            undefined,
        );
        ParticleManager.SetParticleControl(line, 0, Vector(from.x, from.y, from.z + 80));
        ParticleManager.SetParticleControl(line, 1, Vector(pos.x, pos.y, pos.z + 60));
        Timers.CreateTimer(0.45, () => {
            ParticleManager.DestroyParticle(line, false);
            ParticleManager.ReleaseParticleIndex(line);
        });
        const sparks = ParticleManager.CreateParticle(
            "particles/units/heroes/hero_sniper/sniper_assassinate_impact_sparks.vpcf",
            ParticleAttachment.ABSORIGIN_FOLLOW,
            target,
        );
        Timers.CreateTimer(0.45, () => {
            ParticleManager.DestroyParticle(sparks, false);
            ParticleManager.ReleaseParticleIndex(sparks);
        });
        // Extra flash: a bright bolt tracer + a hit explosion on the victim.
        const bolt = ParticleManager.CreateParticle(
            "particles/units/heroes/hero_sniper/sniper_assassinate_line_c.vpcf",
            ParticleAttachment.WORLDORIGIN,
            undefined,
        );
        ParticleManager.SetParticleControl(bolt, 0, Vector(from.x, from.y, from.z + 80));
        ParticleManager.SetParticleControl(bolt, 1, Vector(pos.x, pos.y, pos.z + 60));
        Timers.CreateTimer(0.45, () => {
            ParticleManager.DestroyParticle(bolt, false);
            ParticleManager.ReleaseParticleIndex(bolt);
        });
        const boom = ParticleManager.CreateParticle(
            "particles/units/heroes/hero_sniper/sniper_base_attack_explosion.vpcf",
            ParticleAttachment.ABSORIGIN_FOLLOW,
            target,
        );
        Timers.CreateTimer(0.45, () => {
            ParticleManager.DestroyParticle(boom, false);
            ParticleManager.ReleaseParticleIndex(boom);
        });
        // Native Assassinate sounds — the exact events the real ability plays.
        EmitSoundOn("Ability.Assassinate", parent);
        EmitSoundOn("Hero_Sniper.AssassinateDamage", target);
        ScreenShake(pos, 22, 100, 0.4, 3000, 0, true);
        // 用【暗杀】技能自己的那一整套粒子（不是闪电）：
        // sniper_assassinate.vpcf 主效果 + line_b / line_c / light / glow 弹道 + endpoint / impact_blood 命中。
        const fromPt = Vector(from.x, from.y, from.z + 80);
        const toPt = Vector(pos.x, pos.y, pos.z + 60);
        for (const pName of [
            "particles/units/heroes/hero_sniper/sniper_assassinate_line_b.vpcf",
            "particles/units/heroes/hero_sniper/sniper_assassinate_line_c.vpcf",
            "particles/units/heroes/hero_sniper/sniper_assassinate_light.vpcf",
            "particles/units/heroes/hero_sniper/sniper_assassinate_glow.vpcf",
        ]) {
            const fx = ParticleManager.CreateParticle(pName, ParticleAttachment.WORLDORIGIN, undefined);
            ParticleManager.SetParticleControl(fx, 0, fromPt);
            ParticleManager.SetParticleControl(fx, 1, toPt);
            Timers.CreateTimer(0.45, () => {
                ParticleManager.DestroyParticle(fx, false);
                ParticleManager.ReleaseParticleIndex(fx);
            });
        }
        for (const hitName of [
            "particles/units/heroes/hero_sniper/sniper_assassinate_endpoint.vpcf",
            "particles/units/heroes/hero_sniper/sniper_assassinate_impact_blood.vpcf",
        ]) {
            const hitFx = ParticleManager.CreateParticle(hitName, ParticleAttachment.ABSORIGIN_FOLLOW, target);
            Timers.CreateTimer(0.45, () => {
                ParticleManager.DestroyParticle(hitFx, false);
                ParticleManager.ReleaseParticleIndex(hitFx);
            });
        }
        const hero = parent as CDOTA_BaseNPC_Hero;
        const dmg = abilityScaledValue(hero, "sniper_assassinate", "damage") * (1 + 0.2 * (lvl - 1));
        // 用追踪弹（ProjectileManager.CreateTrackingProjectile + 隐藏技能 ability_rogue_bolt 的
        // OnProjectileHit_ExtraData）→ 伤害只在弹道真正命中目标的那一刻结算（目标逃跑也会追上）。
        fireAssassinateBolt(hero, target, dmg);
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
                fireAssassinateBolt(hero, other, dmg);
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
        const target = event.target;
        if (!target || target.IsNull()) return;
        // Level (stack count): targets 2/2/3/3/4, damage 55% + 5% per extra level.
        const lvl = Math.max(1, this.GetStackCount());
        const maxTargets = 2 + Math.floor((lvl - 1) / 2);
        const splitFactor = 0.55 + 0.05 * (lvl - 1);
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
            const splitDmg = event.damage * splitFactor;
            // 让每支分裂箭也走一次真正的攻击结算（这样黯灭等攻击特效/法球也会对每个目标生效）。
            (parent as CDOTA_BaseNPC).PerformAttack(enemy, true, true, true, true, true, true, false);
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
            // Scepter-style Split Shot: every bounced arrow can also trigger
            // on-hit attack effects (lifesteal, splash, chain lightning, burn,
            // shrapnel, assassinate …). Replay our own ON_ATTACK_LANDED
            // modifiers for this target — split itself is skipped (no recurse).
            for (const m of parent.FindAllModifiers()) {
                if (m === this) continue;
                if (m.GetName().indexOf("modifier_rogue_") !== 0) continue;
                // NOTE: pcall(fn, self, event) — TSTL's normal method call would
                // insert its own self and hand the modifier nil (crash).
                const evt = { attacker: parent, target: enemy, damage: splitDmg };
                const fn = (m as any)["OnAttackLanded"];
                if (fn !== undefined) {
                    pcall(fn, m, evt);
                }
            }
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
