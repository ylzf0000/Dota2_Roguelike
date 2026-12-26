/**
 * 神话进阶（Mythic Ascension）装备配方。
 *
 * 规则（Session 66）：
 *  - 所有神装都是纯正面效果，不带任何负面词条。
 *  - 配方卡不进入随机货架池：只有当背包里同时凑齐全部组件时，
 *    下一波/刷新后的货架才会保底把一张普通卡替换成【可合成】卡。
 *  - 合成消耗组件 + 金币，结果只占 1 格（2→1，背包满也能合）。
 *
 * 纯逻辑模块（只依赖 catalog/meta 数据），供服务端与单测共用。
 */
import { SHOP_ITEMS, ShopCatalogItem } from "./shop_catalog";
import { ShopRollItem, shopTierForCost } from "./shop_meta";

export interface MythicRecipe {
    /** 合成结果 item id（同时是 SHOP_ITEMS 里的图鉴条目 id）。 */
    resultId: string;
    /** 中文名（服务端提示用；客户端名称仍走本地化）。 */
    name: string;
    /** 需要消耗的组件 item id（按件数计）。 */
    ingredientIds: string[];
    /** 组件短名展示文本（HUD 货架卡用）。 */
    needText: string;
    /** 合成手续费（纯金币，不含组件价值）。 */
    cost: number;
}

export interface RecipeShelfEntry {
    item: ShopRollItem;
    sold: boolean;
    recipe?: MythicRecipe;
}

export const RECIPE_CARD_TAGS: string[] = ["可合成", "神话进阶"];

export const MYTHIC_RECIPES: MythicRecipe[] = [
    {
        resultId: "item_rogue_trident",
        name: "三叉戟",
        // 散华 + 夜叉在引擎里会自动合成「散夜对剑」，故组件必须写成合成后的成品。
        ingredientIds: ["item_sange_and_yasha", "item_kaya"],
        needText: "散夜对剑 + 慧光",
        cost: 600,
    },
    {
        resultId: "item_rogue_sun_radiance",
        name: "日冕辉耀",
        ingredientIds: ["item_radiance", "item_relic"],
        needText: "辉耀 + 圣者遗物",
        cost: 800,
    },
    {
        // 实战发现引擎自动合成：散华+夜叉→散夜对剑；圣者遗物+恶魔刀锋→圣剑。
        // 因此三叉戟改用「散夜对剑」，血怒改用「回音战刃」避开跨配方抢组件。
        resultId: "item_rogue_blood_fury",
        name: "狂战斧·血怒",
        ingredientIds: ["item_bfury", "item_echo_sabre"],
        needText: "狂战斧 + 回音战刃",
        cost: 500,
    },
    {
        resultId: "item_rogue_star_cannon",
        name: "星陨巨炮",
        ingredientIds: ["item_greater_crit", "item_lesser_crit"],
        needText: "大炮 + 水晶剑",
        cost: 1200,
    },
];

export function findMythicRecipe(resultId: string): MythicRecipe | undefined {
    for (const r of MYTHIC_RECIPES) {
        if (r.resultId === resultId) return r;
    }
    return undefined;
}

/** 返回仍缺少的组件 id（按重复件数计）。 */
export function missingRecipeIngredients(recipe: MythicRecipe, ownedItemIds: string[]): string[] {
    const have: Record<string, number> = {};
    for (const id of ownedItemIds) have[id] = (have[id] ?? 0) + 1;
    const missing: string[] = [];
    for (const id of recipe.ingredientIds) {
        const n = have[id] ?? 0;
        if (n > 0) have[id] = n - 1;
        else missing.push(id);
    }
    return missing;
}

export function isRecipeReady(recipe: MythicRecipe, ownedItemIds: string[]): boolean {
    return missingRecipeIngredients(recipe, ownedItemIds).length === 0;
}

/** 当前背包里已凑齐组件、可保底出现在货架上的配方（已持有该神装时不再出卡，避免重复合成浪费金币）。 */
export function eligibleMythicRecipes(ownedItemIds: string[]): MythicRecipe[] {
    const out: MythicRecipe[] = [];
    for (const r of MYTHIC_RECIPES) {
        if (ownedItemIds.indexOf(r.resultId) >= 0) continue;
        if (isRecipeReady(r, ownedItemIds)) out.push(r);
    }
    return out;
}

/** 把配方结果包装成货架卡。返回 undefined 说明 catalog 漏了该神装条目。 */
export function recipeShelfCard(recipe: MythicRecipe): ShopRollItem | undefined {
    let def: ShopCatalogItem | undefined = undefined;
    for (const it of SHOP_ITEMS) {
        if (it.id === recipe.resultId) { def = it; break; }
    }
    if (!def) return undefined;
    return {
        id: def.id,
        cost: def.cost,
        cat: def.cat,
        icon: def.icon,
        tier: shopTierForCost(def.cost),
        tags: RECIPE_CARD_TAGS.slice(),
    };
}

/**
 * 就地把 eligible 配方卡注入货架：每个配方替换货架上最贵的一张普通卡（且未售出）。
 * 这样既保底出神装卡，又保留尽量多的便宜可买选项；重复注入不会生成第二张同名卡。
 * 返回本次注入的卡片数。
 */
export function injectRecipeCards(stock: RecipeShelfEntry[], ownedItemIds: string[]): number {
    let injected = 0;
    for (const recipe of eligibleMythicRecipes(ownedItemIds)) {
        let already = false;
        for (const e of stock) {
            if (e.recipe && e.recipe.resultId === recipe.resultId) { already = true; break; }
        }
        if (already) continue;
        const card = recipeShelfCard(recipe);
        if (!card) continue;
        let replaceIdx = -1;
        let worstCost = -1;
        for (let i = 0; i < stock.length; i++) {
            const e = stock[i];
            if (e.recipe || e.sold) continue;
            if (e.item.cost > worstCost) {
                worstCost = e.item.cost;
                replaceIdx = i;
            }
        }
        if (replaceIdx < 0) break;
        stock[replaceIdx] = { item: card, sold: false, recipe };
        injected += 1;
    }
    return injected;
}