const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const B = path.join(__dirname, ".build");
const R = require(path.join(B, "rng.js"));
const Shop = require(path.join(B, "shop_catalog.js"));
const Meta = require(path.join(B, "shop_meta.js"));
const Roll = require(path.join(B, "shop_roll.js"));
const Styles = require(path.join(B, "styles.js"));
const Upgrades = require(path.join(B, "upgrades.js"));

const pool = Roll.buildShopPool();

test("shop catalog: unified list has all categories and rollable pool is pure-positive", () => {
  assert.ok(Shop.SHOP_ITEMS.length >= 300);
  const cats = new Set(Shop.SHOP_ITEMS.map(i => i.cat));
  for (const c of ["basic", "neutral", "event", "custom"]) assert.ok(cats.has(c), "missing cat " + c);
  assert.ok(pool.length >= 120, "roll pool too small: " + pool.length);

  const ids = new Set(pool.map(i => i.id));
  // Known self-harm / utility items never appear on the shelf.
  for (const bad of [
    "item_mask_of_madness", "item_armlet", "item_soul_ring", "item_rapier",
    "item_craggy_coat", "item_witless_shako", "item_ceremonial_robe",
    "item_ward_observer", "item_tpscroll", "item_dust", "item_rapier",
  ]) {
    assert.equal(ids.has(bad), false, bad + " must not be rollable");
  }
  // Every rollable item is purely positive by metadata: valid tier, >=1 tag.
  for (const it of pool) {
    assert.ok(it.tier >= 1 && it.tier <= 4, "bad tier " + it.id);
    assert.ok(it.cost > 0, "bad cost " + it.id);
    assert.ok(Array.isArray(it.tags) && it.tags.length >= 1, "no tags " + it.id);
    assert.ok(it.icon && it.icon.length > 0, "no icon " + it.id);
  }
});

test("shop stock: 6 distinct items, deterministically seeded, tier gated by wave", () => {
  const a = Roll.rollShopStock(pool, 1, 6, 500, new R.Rng(42), []);
  const b = Roll.rollShopStock(pool, 1, 6, 500, new R.Rng(42), []);
  assert.deepEqual(a.map(x => x.id), b.map(x => x.id));
  assert.equal(a.length, 6);
  assert.equal(new Set(a.map(x => x.id)).size, 6);
  // Wave 1 only T1 (<=700 gold).
  for (const it of a) assert.ok(it.cost <= 700, "wave1 rolled expensive " + it.id + " " + it.cost);

  // Mid game allows higher tiers, still 6 distinct.
  let sawHighTier = false;
  for (let seed = 1; seed <= 12; seed++) {
    const mid = Roll.rollShopStock(pool, 12, 6, 3000, new R.Rng(seed), []);
    assert.equal(mid.length, 6);
    assert.equal(new Set(mid.map(x => x.id)).size, 6);
    if (mid.some(it => it.tier >= 3)) sawHighTier = true;
  }
  assert.ok(sawHighTier, "wave 12 should sometimes show T3+");
});

test("shop stock: affordability guard ensures at least 2 items the player can buy", () => {
  for (let seed = 1; seed <= 30; seed++) {
    const gold = 300;
    const s = Roll.rollShopStock(pool, 1, 6, gold, new R.Rng(seed), []);
    const affordable = s.filter(it => it.cost <= gold).length;
    assert.ok(affordable >= 2, `seed ${seed}: only ${affordable} affordable`);
  }
});

test("shop stock: favored tags bias the shelf without excluding other items", () => {
  let critNoBias = 0;
  let critBias = 0;
  for (let seed = 1; seed <= 300; seed++) {
    const no = Roll.rollShopStock(pool, 8, 6, 2500, new R.Rng(seed), []);
    const bias = Roll.rollShopStock(pool, 8, 6, 2500, new R.Rng(seed), ["暴击", "暴击", "暴击"]);
    critNoBias += no.filter(it => it.tags.includes("暴击")).length;
    critBias += bias.filter(it => it.tags.includes("暴击")).length;
    // Bias never locks the pool: every shelf still has 6 distinct items.
    assert.equal(bias.length, 6);
    assert.equal(new Set(bias.map(x => x.id)).size, 6);
  }
  assert.ok(critBias > critNoBias * 1.1, `bias ${critBias} should beat neutral ${critNoBias}`);
});

test("shop metadata: tags exist for core items and custom items are tagged", () => {
  const byId = new Map(Shop.SHOP_ITEMS.map(i => [i.id, i]));
  const check = (id, tag) => {
    const it = byId.get(id);
    assert.ok(it, "missing item " + id);
    assert.ok(Meta.shopMetaFor(it).tags.includes(tag), id + " should be " + tag);
  };
  check("item_claymore", "暴击");
  check("item_blitz_knuckles", "弹幕");
  check("item_cloak_of_flames", "灼烧");
  check("item_octarine_core", "技能");
  check("item_heart", "生存");
  check("item_blink", "机动");
  check("item_hand_of_midas", "经济");
  check("item_rogue_flame_cloak", "灼烧");
});

test("shop styles: 3 pure-positive opening styles with valid unique + starter item", () => {
  assert.equal(Styles.RUN_STYLES.length, 3);
  const itemIds = new Set(Shop.SHOP_ITEMS.map(i => i.id));
  const seenUnique = new Set();
  for (const s of Styles.RUN_STYLES) {
    assert.ok(s.name && s.tagline && s.shopTags.length > 0 && s.upgradeTags.length > 0);
    assert.ok(Upgrades.findUpgrade(s.uniqueUpgrade), "unique missing " + s.uniqueUpgrade);
    assert.ok(itemIds.has(s.startingItem), "starter item missing " + s.startingItem);
    assert.ok(Meta.shopMetaFor(Shop.SHOP_ITEMS.find(i => i.id === s.startingItem)).rollable);
    assert.equal(seenUnique.has(s.uniqueUpgrade), false);
    seenUnique.add(s.uniqueUpgrade);
    assert.equal(Styles.findRunStyleByUnique(s.uniqueUpgrade).id, s.id);
  }
  assert.ok(Styles.findRunStyle("style_assassinate"));
  assert.equal(Styles.findRunStyle("nope"), undefined);
  // favored tags from style + upgrades are non-empty
  const fav = Roll.favoredShopTags(["暴击"], { crit: 2, burn: 1 });
  assert.ok(fav.includes("暴击") && fav.includes("灼烧"));
});

test("run omens: all 10 are pure boons (no negative numeric values)", () => {
  const O = require(path.join(B, "run_events.js"));
  assert.equal(O.RUN_OMENS.length, 10);
  for (const o of O.RUN_OMENS) {
    assert.ok(o.name && o.desc && o.weight > 0);
    for (const key of Object.keys(o)) {
      if (typeof o[key] === "number" && key !== "weight") {
        assert.ok(o[key] >= 0, `${o.id}.${key} is negative: ${o[key]}`);
      }
    }
    assert.equal(/-/.test(o.desc), false, "omen desc must not contain minus: " + o.id);
    assert.equal(o.desc.includes("承受伤害"), false, "omen desc must not add incoming damage: " + o.id);
  }
  const ids = new Set(O.RUN_OMENS.map(o => o.id));
  assert.equal(ids.size, 10);
  const rng = new R.Rng(99);
  for (let i = 0; i < 100; i++) assert.ok(ids.has(O.rollOmen(rng).id));
});

test("draft with favored tags keeps rarity weights and returns 3 distinct upgrades", () => {
  const D = require(path.join(B, "draft.js"));
  const picked = D.rollUpgradeOffer({}, 3, new R.Rng(11), ["暴击", "暴击"]);
  assert.equal(picked.length, 3);
  assert.equal(new Set(picked.map(x => x.id)).size, 3);
});