import { EXTRA_SHOP_ITEMS } from "./extra_shop_data";
import { BASIC_SHOP_ITEMS } from "./basic_shop_data";

/**
 * Unified shop catalog shown in the HUD 装备库 panel.
 * Everything the player can buy now lives here — the native F4 shop is removed.
 * The actual per-wave stock is rolled from this catalog by shop_roll.ts.
 */
export interface ShopCatalogItem {
    id: string;
    cost: number;
    /** "basic" | "neutral" | "event" | "custom" */
    cat: string;
    icon: string;
}

export const SHOP_ITEMS: ShopCatalogItem[] = [...BASIC_SHOP_ITEMS, ...EXTRA_SHOP_ITEMS];