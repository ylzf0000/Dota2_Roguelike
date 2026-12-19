import { BaseAbility, registerAbility } from "../lib/dota_ts_adapter";

// Attribute potions sold in the native Dota shop (npc_items_custom.txt).
// They are consumed automatically by GameMode.tickPotions(): each one gives
// a permanent +2 to the matching attribute (stacked modifier_rogue_attr_*).

@registerAbility()
export class item_rogue_potion_str extends BaseAbility {}

@registerAbility()
export class item_rogue_potion_agi extends BaseAbility {}

@registerAbility()
export class item_rogue_potion_int extends BaseAbility {}