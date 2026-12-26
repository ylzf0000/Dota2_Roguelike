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
  assert.ok(pool.length >= 90 && pool.length <= 125, "curated roll pool should be 90..125: " + pool.length);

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

test("shop styles: 10 pure-positive opening styles across 3 heroes with valid uniques + starter items", () => {
  assert.equal(Styles.RUN_STYLES.length, 10);
  const itemIds = new Set(Shop.SHOP_ITEMS.map(i => i.id));
  const seenUnique = new Set();
  const heroIds = new Set(Styles.RUN_STYLES.map(s => s.heroId));
  assert.equal(heroIds.size, 3);
  for (const s of Styles.RUN_STYLES) {
    assert.ok(s.name && s.tagline && s.shopTags.length > 0 && s.upgradeTags.length > 0);
    const u = Upgrades.findUpgrade(s.uniqueUpgrade);
    assert.ok(u, "unique missing " + s.uniqueUpgrade);
    assert.ok(u.hero === undefined || u.hero === s.heroId, "style unique must belong to its hero: " + s.id);
    assert.ok(itemIds.has(s.startingItem), "starter item missing " + s.startingItem);
    assert.ok(Meta.shopMetaFor(Shop.SHOP_ITEMS.find(i => i.id === s.startingItem)).rollable);
    const key = s.heroId + ":" + s.uniqueUpgrade;
    assert.equal(seenUnique.has(key), false, "duplicate unique in same hero: " + key);
    seenUnique.add(key);
    assert.equal(Styles.findRunStyleByUnique(s.uniqueUpgrade, s.heroId).id, s.id);
  }
  assert.equal(Styles.stylesForHero("sniper").length, 3);
  assert.equal(Styles.stylesForHero("juggernaut").length, 3);
  assert.equal(Styles.stylesForHero("phantom_assassin").length, 4);
  assert.ok(Styles.findRunStyle("style_pa_dagger"));
  assert.ok(Styles.findRunStyle("style_pa_ambush"));
  assert.ok(Styles.findRunStyle("style_pa_brawl"));
  assert.ok(Styles.findRunStyle("style_pa_glass"));
  assert.ok(Styles.findRunStyle("style_assassinate"));
  assert.equal(Styles.findRunStyle("nope"), undefined);
  // favored tags from style + upgrades are non-empty
  const fav = Roll.favoredShopTags(["暴击"], { crit: 2, burn: 1 });
  assert.ok(fav.includes("暴击") && fav.includes("灼烧"));
});

test("heroes: three playable heroes (one ranged + two melee) with distinct base modifiers and skill orders", () => {
  const H = require(path.join(B, "heroes.js"));
  assert.equal(H.HEROES.length, 3);
  const sniper = H.findHero("sniper");
  const jugg = H.findHero("juggernaut");
  const pa = H.findHero("phantom_assassin");
  assert.ok(sniper && jugg && pa);
  assert.equal(sniper.melee, false);
  assert.equal(jugg.melee, true);
  assert.equal(pa.melee, true);
  assert.equal(sniper.heroName, "npc_dota_hero_sniper");
  assert.equal(jugg.heroName, "npc_dota_hero_juggernaut");
  assert.equal(pa.heroName, "npc_dota_hero_phantom_assassin");
  assert.notEqual(sniper.baseModifier, jugg.baseModifier);
  assert.notEqual(pa.baseModifier, jugg.baseModifier);
  assert.notEqual(pa.baseModifier, sniper.baseModifier);
  assert.ok(sniper.skillOrder.every(n => n === "" || n.indexOf("sniper_") === 0));
  assert.ok(jugg.skillOrder.some(n => n === "juggernaut_blade_fury"));
  assert.ok(jugg.skillOrder.indexOf("sniper_shrapnel") < 0);
  assert.ok(pa.skillOrder.some(n => n === "phantom_assassin_stifling_dagger"));
  assert.ok(pa.skillOrder.some(n => n === "phantom_assassin_phantom_strike"));
  assert.ok(pa.skillOrder.some(n => n === "phantom_assassin_immaterial"));
  assert.equal(pa.skillOrder[0], "phantom_assassin_immaterial");
  assert.ok(pa.skillOrder.some(n => n === "phantom_assassin_coup_de_grace"));
  assert.equal(pa.skillOrder.indexOf("sniper_shrapnel") < 0, true);
  // Ultimate unlocked at hero level 6 in the per-level plan.
  assert.equal(pa.skillOrder[5], "phantom_assassin_coup_de_grace");
  assert.equal(H.defaultHero().id, "sniper");
});

test("hero-scoped upgrades: each hero only sees its own uniques; PA's four styles stay on PA", () => {
  const D = require(path.join(B, "draft.js"));
  const sniperPool = D.draftablePool({}, "sniper").map(u => u.id);
  const juggPool = D.draftablePool({}, "juggernaut").map(u => u.id);
  const paPool = D.draftablePool({}, "phantom_assassin").map(u => u.id);
  assert.ok(sniperPool.includes("unique_shrapnel") && sniperPool.includes("unique_assassinate"));
  assert.equal(sniperPool.includes("unique_whirlwind"), false);
  assert.equal(sniperPool.includes("unique_blood_slash"), false);
  assert.equal(sniperPool.includes("unique_pa_dagger"), false);
  assert.ok(juggPool.includes("unique_whirlwind") && juggPool.includes("unique_blood_slash"));
  assert.equal(juggPool.includes("unique_shrapnel"), false);
  assert.equal(juggPool.includes("unique_assassinate"), false);
  assert.equal(juggPool.includes("assassinate_aoe"), false);
  assert.equal(juggPool.includes("range"), false);
  assert.ok(juggPool.includes("unique_split"));
  assert.equal(juggPool.includes("unique_pa_glass"), false);
  for (const id of ["unique_pa_dagger", "unique_pa_ambush", "unique_pa_brawl", "unique_pa_glass"]) {
    assert.ok(paPool.includes(id), "PA pool missing " + id);
    assert.equal(sniperPool.includes(id), false);
    assert.equal(juggPool.includes(id), false);
  }
  assert.equal(paPool.includes("unique_split"), true); // shared with other heroes
  assert.equal(paPool.includes("unique_shrapnel"), false);
  assert.equal(paPool.includes("unique_whirlwind"), false);
  assert.equal(paPool.includes("unique_blood_slash"), false);
  assert.equal(paPool.includes("range"), false);
  // 40 draws for each hero: no foreign exclusive upgrades ever offered
  for (let seed = 1; seed <= 40; seed++) {
    for (const d of D.rollUpgradeOffer({}, 3, new R.Rng(seed), [], "juggernaut")) {
      assert.ok(juggPool.includes(d.id), "juggernaut offered foreign upgrade " + d.id);
    }
    for (const d of D.rollUpgradeOffer({}, 3, new R.Rng(seed), [], "sniper")) {
      assert.ok(sniperPool.includes(d.id), "sniper offered foreign upgrade " + d.id);
    }
    for (const d of D.rollUpgradeOffer({}, 3, new R.Rng(seed), [], "phantom_assassin")) {
      assert.ok(paPool.includes(d.id), "PA offered foreign upgrade " + d.id);
    }
  }
});

test("PA four styles: pure-positive numbers and no numeric downsides", () => {
  const V = require(path.join(B, "upgrade_values.js"));
  for (const id of ["unique_pa_dagger", "unique_pa_ambush", "unique_pa_glass"]) {
    for (let lvl = 1; lvl <= 5; lvl++) {
      const v = V.upgradeNumbers(id, lvl);
      for (const k of Object.keys(v)) assert.ok(v[k] > 0, `${id} L${lvl}.${k} must be positive`);
    }
  }
  for (let lvl = 1; lvl <= 5; lvl++) {
    const v = V.upgradeNumbers("unique_pa_brawl", lvl);
    for (const k of Object.keys(v)) assert.ok(v[k] > 0, `unique_pa_brawl L${lvl}.${k} must be positive`);
  }
  // Brawl evasion adds on top of base/native evasion and never subtracts.
  assert.ok(V.upgradeNumbers("unique_pa_brawl", 5).evasionPct > V.upgradeNumbers("unique_pa_brawl", 1).evasionPct);
  // Glass cannon is pure upside: damage/attack speed/proc all increase with level.
  assert.ok(V.upgradeNumbers("unique_pa_glass", 5).dmgPct > V.upgradeNumbers("unique_pa_glass", 1).dmgPct);
  assert.ok(V.upgradeNumbers("unique_pa_glass", 5).asBonus > V.upgradeNumbers("unique_pa_glass", 1).asBonus);
  assert.ok(V.upgradeNumbers("unique_pa_dagger", 5).daggers > V.upgradeNumbers("unique_pa_dagger", 1).daggers);
  assert.ok(V.upgradeNumbers("unique_pa_ambush", 5).atkPct > V.upgradeNumbers("unique_pa_ambush", 1).atkPct);
  for (const id of ["unique_pa_dagger", "unique_pa_ambush", "unique_pa_brawl", "unique_pa_glass"]) {
    const desc = Upgrades.upgradeDesc(id, 1);
    assert.equal(desc.includes("减"), false, id + " desc must not mention a penalty: " + desc);
    assert.equal(desc.includes("承受伤害"), false, id + " desc must not add incoming damage: " + desc);
  }
});

test("contracts: 3 pure-positive rule-changing choices with no numeric negatives", () => {
  const C = require(path.join(B, "contracts.js"));
  assert.equal(C.RUN_CONTRACTS.length, 3);
  const ids = new Set();
  for (const c of C.RUN_CONTRACTS) {
    assert.ok(c.name && c.desc && c.icon && c.tags.length > 0);
    assert.equal(ids.has(c.id), false);
    ids.add(c.id);
    assert.equal(C.findContract(c.id), c);
    assert.equal(c.desc.includes("-"), false, "contract desc must not contain a minus: " + c.id);
  }
  assert.ok(C.findContract("contract_blood") && C.findContract("contract_bulwark") && C.findContract("contract_greed"));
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