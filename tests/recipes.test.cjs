const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const B = path.join(__dirname, ".build");
const R = require(path.join(B, "rng.js"));
const Shop = require(path.join(B, "shop_catalog.js"));
const Meta = require(path.join(B, "shop_meta.js"));
const Roll = require(path.join(B, "shop_roll.js"));
const Recipes = require(path.join(B, "recipes.js"));

test("mythic recipes: 4 pure-positive upgrades with valid components and full-refund pricing", () => {
  assert.equal(Recipes.MYTHIC_RECIPES.length, 4);
  const byId = new Map(Shop.SHOP_ITEMS.map(i => [i.id, i]));
  const poolIds = new Set(Roll.buildShopPool().map(i => i.id));
  const expected = {
    item_rogue_trident: 6600,
    item_rogue_sun_radiance: 8900,
    item_rogue_blood_fury: 7100,
    item_rogue_star_cannon: 8400,
  };
  const seen = new Set();
  for (const r of Recipes.MYTHIC_RECIPES) {
    assert.ok(r.name && r.needText && r.cost > 0, "bad recipe metadata: " + r.resultId);
    assert.equal(seen.has(r.resultId), false, "duplicate result: " + r.resultId);
    seen.add(r.resultId);
    assert.equal(Recipes.findMythicRecipe(r.resultId), r);
    assert.equal(/-/.test(r.name + r.needText), false, "recipe display must not contain a minus: " + r.resultId);

    const result = byId.get(r.resultId);
    assert.ok(result, "missing result catalog entry " + r.resultId);
    assert.equal(result.cat, "custom");
    assert.equal(result.cost, expected[r.resultId], "unexpected total cost for " + r.resultId);
    assert.equal(poolIds.has(r.resultId), false, "mythic result must never be rolled directly");
    assert.equal(Meta.shopMetaFor(result).rollable, false, "mythic result must be catalog-only: " + r.resultId);

    let ingredientValue = 0;
    for (const ing of r.ingredientIds) {
      const it = byId.get(ing);
      assert.ok(it, "missing ingredient " + ing);
      assert.equal(Meta.shopMetaFor(it).rollable, true, "ingredient must be shelf-buyable: " + ing);
      ingredientValue += it.cost;
    }
    assert.equal(result.cost, ingredientValue + r.cost, "result price must equal components + fee: " + r.resultId);
  }
  // Requested recipes are present with the promised components.
  assert.deepEqual(Recipes.findMythicRecipe("item_rogue_trident").ingredientIds, ["item_sange_and_yasha", "item_kaya"]);
  assert.deepEqual(Recipes.findMythicRecipe("item_rogue_sun_radiance").ingredientIds, ["item_radiance", "item_relic"]);
  assert.deepEqual(Recipes.findMythicRecipe("item_rogue_blood_fury").ingredientIds, ["item_bfury", "item_echo_sabre"]);
  assert.deepEqual(Recipes.findMythicRecipe("item_rogue_star_cannon").ingredientIds, ["item_greater_crit", "item_lesser_crit"]);
});

test("mythic recipes: eligibility requires every component and handles multiple sets", () => {
  const trident = Recipes.findMythicRecipe("item_rogue_trident");
  assert.deepEqual(Recipes.missingRecipeIngredients(trident, ["item_sange_and_yasha"]), ["item_kaya"]);
  assert.deepEqual(Recipes.missingRecipeIngredients(trident, ["item_sange_and_yasha", "item_sange_and_yasha"]), ["item_kaya"]);
  assert.equal(Recipes.isRecipeReady(trident, ["item_sange_and_yasha", "item_kaya"]), true);
  assert.deepEqual(Recipes.eligibleMythicRecipes(["item_sange_and_yasha"]), []);
  assert.deepEqual(
    Recipes.eligibleMythicRecipes(["item_sange_and_yasha", "item_kaya"]).map(r => r.resultId),
    ["item_rogue_trident"],
  );
  assert.deepEqual(
    Recipes.eligibleMythicRecipes(["item_sange_and_yasha", "item_kaya", "item_radiance", "item_relic"]).map(r => r.resultId),
    ["item_rogue_trident", "item_rogue_sun_radiance"],
  );
  // Already owning the mythic itself suppresses its recipe card even with spare components.
  assert.deepEqual(
    Recipes.eligibleMythicRecipes(["item_rogue_trident", "item_sange_and_yasha", "item_kaya"]),
    [],
  );
  assert.equal(Recipes.findMythicRecipe("item_not_a_recipe"), undefined);
});

test("mythic shelf cards: eligible recipes replace the priciest card and never duplicate", () => {
  const card = Recipes.recipeShelfCard(Recipes.findMythicRecipe("item_rogue_trident"));
  assert.ok(card);
  assert.equal(card.id, "item_rogue_trident");
  assert.equal(card.cost, 6600);
  assert.ok(card.tags.includes("可合成") && card.tags.includes("神话进阶"));

  const stock = Roll.rollShopStock(Roll.buildShopPool(), 12, 6, 9000, new R.Rng(7), []).map(it => ({ item: it, sold: false }));
  const originalCount = stock.length;
  const owned = ["item_sange_and_yasha", "item_kaya"];
  assert.equal(Recipes.injectRecipeCards(stock, owned), 1);
  assert.equal(stock.length, originalCount);
  const matches = stock.filter(e => e.recipe && e.recipe.resultId === "item_rogue_trident");
  assert.equal(matches.length, 1);
  assert.equal(matches[0].item.id, "item_rogue_trident");
  assert.equal(matches[0].item.cost, 6600);
  assert.equal(matches[0].sold, false);
  // No duplicate recipe card on repeated injection.
  assert.equal(Recipes.injectRecipeCards(stock, owned), 0);
  assert.equal(stock.filter(e => e.recipe).length, 1);

  // Two complete recipes inject two cards, keeping all 6 shelf slots distinct.
  const stock2 = Roll.rollShopStock(Roll.buildShopPool(), 12, 6, 9000, new R.Rng(11), []).map(it => ({ item: it, sold: false }));
  const injected = Recipes.injectRecipeCards(stock2, owned.concat(["item_radiance", "item_relic"]));
  assert.equal(injected, 2);
  assert.equal(stock2.length, 6);
  assert.equal(new Set(stock2.map(e => e.item.id)).size, 6);
  assert.equal(stock2.filter(e => e.recipe).length, 2);
});

test("mythic shelf cards: injection still works when the shelf has fewer normal cards", () => {
  const stock = [
    { item: { id: "item_a", cost: 700, cat: "basic", icon: "a", tier: 1, tags: [] }, sold: false },
    { item: { id: "item_b", cost: 2000, cat: "basic", icon: "b", tier: 2, tags: [] }, sold: false },
  ];
  assert.equal(Recipes.injectRecipeCards(stock, ["item_radiance", "item_relic"]), 1);
  assert.equal(stock.length, 2);
  assert.equal(stock.filter(e => e.recipe).length, 1);
  // Existing recipe card in the shelf is preserved.
  const before = stock.find(e => e.recipe);
  assert.equal(Recipes.injectRecipeCards(stock, ["item_radiance", "item_relic"]), 0);
  assert.equal(stock.find(e => e.recipe), before);
});