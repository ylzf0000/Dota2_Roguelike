import { BaseAbility, registerAbility } from "../lib/dota_ts_adapter";

// 隐藏辅助技能：被动暗杀的「追踪弹」用它的 OnProjectileHit_ExtraData 回调，
// 保证伤害是在弹道真正命中目标的那一刻才结算（目标跑动也追得上）。
@registerAbility()
export class ability_rogue_bolt extends BaseAbility {
    OnProjectileHit_ExtraData(target: CDOTA_BaseNPC | undefined, location: Vector, extraData: object): boolean {
        if (!IsServer()) return true;
        const self = this as unknown as { GetCaster(): CDOTA_BaseNPC | undefined };
        const caster = self.GetCaster();
        const ed = extraData as unknown as { dmg: number };
        if (target && !target.IsNull() && target.IsAlive() && caster) {
            ApplyDamage({
                victim: target,
                attacker: caster,
                damage: ed.dmg,
                damage_type: DamageTypes.MAGICAL,
            });
        }
        return true;
    }
}