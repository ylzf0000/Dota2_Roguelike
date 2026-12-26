import { BaseItem, registerAbility } from "../lib/dota_ts_adapter";

// ---------------------------------------------------------------------------
// Roguelike 商店自定义装备（参考《福佑大乱斗》的自定义装备思路，自行实现）
//
//   item_rogue_living_seed   草木之灵   主动：回复 25% 最大生命 + 15% 最大魔法
//   item_rogue_flame_cloak   烈焰斗篷   被动：每秒灼烧 450 范围敌人（30 + 1.5% 最大生命）
//   item_rogue_giant_ring    巨人戒指   主动：6 秒内 +40% 最大生命 / +30 攻击 / +8 护甲
//   item_rogue_mjolnir_true  雷神之锤·真 被动：25% 概率连锁闪电 4 目标 110 伤害
//   item_rogue_bless_box     福佑礼盒   消耗品：随机获得一项永久小加成
//   item_rogue_trident       三叉戟     神话进阶：三色裁决（每 5 次普攻范围爆发）
//   item_rogue_sun_radiance  日冕辉耀   神话进阶：日蚀光环（持续灼烧 + 周期日蚀回血）
//   item_rogue_blood_fury    狂战斧·血怒 神话进阶：顺劈 + 每 4 次普攻血怒斩
//   item_rogue_star_cannon   星陨巨炮   神话进阶：高倍暴击 + 暴击溅射
//
// KV 定义在 game/scripts/npc/items/rogue_custom_items.txt（由 npc_items_custom.txt #base）。
// 对应的 modifier 全部放在 modifiers/rogue_modifiers.ts —— 游廊（非 tools）没有 debug 库，
// safe_debug 会把所有 @registerModifier 都当成在 modifiers/rogue_modifiers.lua 里，
// 所以 @registerModifier 只能写在那个文件里（否则正式版 LinkLuaModifier 会指向错误的文件）。
// ---------------------------------------------------------------------------

@registerAbility()
export class item_rogue_living_seed extends BaseItem {
    OnSpellStart(): void {
        if (!IsServer()) return;
        const caster = this.GetCaster();
        if (!caster || caster.IsNull() || !caster.IsAlive()) return;
        caster.Heal(caster.GetMaxHealth() * 0.25, undefined);
        const hero = caster as CDOTA_BaseNPC_Hero;
        if (hero.GiveMana !== undefined) hero.GiveMana(hero.GetMaxMana() * 0.15);
        print("[roguelike] item living_seed cast: heal 25% hp + 15% mana");
    }
}

@registerAbility()
export class item_rogue_flame_cloak extends BaseItem {
    GetIntrinsicModifierName(): string {
        return "modifier_rogue_item_flame_cloak";
    }
}

@registerAbility()
export class item_rogue_giant_ring extends BaseItem {
    OnSpellStart(): void {
        if (!IsServer()) return;
        const caster = this.GetCaster();
        if (!caster || caster.IsNull() || !caster.IsAlive()) return;
        caster.AddNewModifier(caster, this, "modifier_rogue_item_giant_ring", { duration: 6 });
        print("[roguelike] item giant_ring cast: +40% hp / +30 dmg / +8 armor for 6s");
    }
}

@registerAbility()
export class item_rogue_mjolnir_true extends BaseItem {
    GetIntrinsicModifierName(): string {
        return "modifier_rogue_item_mjolnir_true";
    }
}

@registerAbility()
export class item_rogue_trident extends BaseItem {
    GetIntrinsicModifierName(): string {
        return "modifier_rogue_item_trident";
    }
}

@registerAbility()
export class item_rogue_sun_radiance extends BaseItem {
    GetIntrinsicModifierName(): string {
        return "modifier_rogue_item_sun_radiance";
    }
}

@registerAbility()
export class item_rogue_blood_fury extends BaseItem {
    GetIntrinsicModifierName(): string {
        return "modifier_rogue_item_blood_fury";
    }
}

@registerAbility()
export class item_rogue_star_cannon extends BaseItem {
    GetIntrinsicModifierName(): string {
        return "modifier_rogue_item_star_cannon";
    }
}

/** 福佑礼盒的永久小加成（可叠加）：重挂 + 强制重算属性，面板/血条立刻生效。 */
function addGiftStack(hero: CDOTA_BaseNPC_Hero, modName: string): void {
    const existing = hero.FindModifierByName(modName);
    const next = (existing ? existing.GetStackCount() : 0) + 1;
    if (existing) hero.RemoveModifierByName(modName);
    const m = hero.AddNewModifier(hero, undefined, modName, {});
    if (m !== undefined) m.SetStackCount(next);
    hero.CalculateStatBonus(true);
}

@registerAbility()
export class item_rogue_bless_box extends BaseItem {
    OnSpellStart(): void {
        if (!IsServer()) return;
        const caster = this.GetCaster();
        if (!caster || caster.IsNull() || !caster.IsAlive()) return;
        const hero = caster as CDOTA_BaseNPC_Hero;
        const roll = RandomInt(1, 6);
        let msg = "";
        if (roll === 1) { addGiftStack(hero, "modifier_rogue_gift_attack"); msg = "攻击 +20"; }
        else if (roll === 2) { addGiftStack(hero, "modifier_rogue_gift_speed"); msg = "攻速 +15"; }
        else if (roll === 3) { addGiftStack(hero, "modifier_rogue_gift_health"); msg = "最大生命 +200"; hero.Heal(200, undefined); }
        else if (roll === 4) { addGiftStack(hero, "modifier_rogue_gift_armor"); msg = "护甲 +4"; }
        else if (roll === 5) { addGiftStack(hero, "modifier_rogue_gift_regen"); msg = "生命回复 +2/秒"; }
        else { hero.ModifyGold(150, false, ModifyGoldReason.UNSPECIFIED); msg = "金币 +150"; }
        print(`[roguelike] bless box opened -> ${msg}`);
        const item = this as unknown as CDOTA_Item;
        const charges = item.GetCurrentCharges();
        if (charges > 1) item.SetCurrentCharges(charges - 1);
        else caster.RemoveItem(item);
    }
}