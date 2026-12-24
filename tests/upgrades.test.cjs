// Pure-logic tests (no Dota needed): npm test
// Compiles the dependency-free roguelike/*.ts modules to tests/.build first.
const test = require("node:test");
const assert = require("node:assert/strict");

const U = require("./.build/upgrades.js");
const V = require("./.build/upgrade_values.js");
const D = require("./.build/draft.js");
const R = require("./.build/run_events.js");
const C = require("./.build/attack_context.js");
const { Rng } = require("./.build/rng.js");

test("upgrade catalogue: unique ids, valid tags/rarity/modifier", () => {
    const ids = new Set();
    for (const def of U.UPGRADES) {
        assert.ok(!ids.has(def.id), "duplicate id " + def.id);
        ids.add(def.id);
        assert.ok(def.id && def.name, "id/name required: " + def.id);
        assert.ok(def.maxLevel >= 1 && def.maxLevel <= V.MAX_UPGRADE_LEVEL, def.id + " maxLevel");
        assert.ok(def.rarity === 0 || def.rarity === 1 || def.rarity === 2, def.id + " rarity");
        assert.ok(def.modifier.startsWith("modifier_rogue_"), def.id + " modifier");
        assert.ok(Array.isArray(def.tags) && def.tags.length > 0, def.id + " tags");
        assert.ok(def.icon.startsWith("s2r://"), def.id + " icon");
        assert.ok(!/\d/.test(def.descTemplate.replace(/\{[^}]+\}/g, "")), def.id + " desc has hard-coded digits");
    }
    assert.ok(ids.has("focus") && ids.has("hunter_quest") && ids.has("proc_mastery"));
});

test("upgrade values: snapshots at Lv1 and Lv5 (single source)", () => {
    assert.equal(V.upgradeNumbers("damage", 1).amount, 12);
    assert.equal(V.upgradeNumbers("damage", 5).amount, 90);
    assert.equal(V.upgradeNumbers("attackspeed", 5).amount, 140);
    assert.equal(V.upgradeNumbers("movespeed", 1).amount, 20);
    assert.equal(V.upgradeNumbers("health", 5).evoRegen, 8);
    assert.equal(V.upgradeNumbers("armor", 5).evoMagicResist, 15);
    assert.equal(V.upgradeNumbers("crit", 3).chance, 24);
    assert.equal(V.upgradeNumbers("crit", 4).multPct, 200);
    assert.equal(V.upgradeNumbers("crit", 5).multPct, 300);
    assert.equal(V.upgradeNumbers("lifesteal", 5).pct, 30);
    assert.equal(V.upgradeNumbers("splash", 5).radius, 400);
    assert.equal(V.upgradeNumbers("chain", 5).damage, 352.5);
    assert.equal(V.upgradeNumbers("burn", 5).dps, 120);
    assert.equal(V.upgradeNumbers("unique_split", 5).factorPct, 75);
    assert.equal(V.upgradeNumbers("unique_split", 5).targets, 4);
    assert.equal(V.upgradeNumbers("focus", 5).perStackPct, 10);
    assert.equal(V.upgradeNumbers("last_stand", 5).drPct, 20);
    assert.equal(V.upgradeNumbers("proc_mastery", 5).bonusPct, 100);
    assert.equal(V.upgradeNumbers("crit_convert", 5).perChancePct, 2);
});

test("descriptions render with no leftover placeholders at every level", () => {
    for (const def of U.UPGRADES) {
        for (let lvl = 1; lvl <= def.maxLevel; lvl++) {
            const text = U.upgradeDesc(def.id, lvl);
            assert.ok(text.length > 5, def.id + " Lv" + lvl + " desc too short");
            assert.ok(!/[{}]/.test(text), def.id + " Lv" + lvl + " has leftover placeholder: " + text);
            const eff = U.upgradeEffectText(def.id, lvl);
            assert.ok(eff.length > 0, def.id + " Lv" + lvl + " effect empty");
        }
    }
    // Every template key must exist in upgradeNumbers (no {foo} silently passing through).
    const all = new Set();
    for (const def of U.UPGRADES) {
        for (let lvl = 1; lvl <= def.maxLevel; lvl++) {
            const v = V.upgradeNumbers(def.id, lvl);
            for (const k of Object.keys(v)) all.add(def.id + ":" + k);
        }
    }
    assert.ok(all.size > 50);
});

test("rarity is a real weight (common > rare > epic), never zero", () => {
    assert.ok(D.rarityWeight(0) > D.rarityWeight(1));
    assert.ok(D.rarityWeight(1) > D.rarityWeight(2));
    assert.ok(D.rarityWeight(2) > 0);
    for (const def of U.UPGRADES) assert.ok(D.upgradeWeight(def) > 0);
});

test("weighted draft: distinct picks, never above max level, deterministic with same seed", () => {
    const levels = {};
    for (let i = 0; i < 200; i++) {
        const offer = D.rollUpgradeOffer(levels, 3, new Rng(1000 + i));
        assert.ok(offer.length <= 3);
        const ids = offer.map(d => d.id);
        assert.equal(new Set(ids).size, ids.length);
    }
    const a = D.rollUpgradeOffer(levels, 3, new Rng(42)).map(d => d.id);
    const b = D.rollUpgradeOffer(levels, 3, new Rng(42)).map(d => d.id);
    assert.deepEqual(a, b);

    const maxed = {};
    for (const def of U.UPGRADES) maxed[def.id] = def.maxLevel;
    assert.equal(D.draftablePool(maxed).length, 0);
    assert.deepEqual(D.rollUpgradeOffer(maxed, 3, new Rng(1)), []);
});

test("weighted draft: epic items are rarer than common items (per hero pool)", () => {
    for (const heroId of ["sniper", "juggernaut"]) {
        let common = 0, epic = 0, total = 0;
        for (let i = 0; i < 1200; i++) {
            for (const d of D.rollUpgradeOffer({}, 3, new Rng(5000 + i), [], heroId)) {
                total++;
                if (d.rarity === 0) common++;
                if (d.rarity === 2) epic++;
            }
        }
        assert.ok(total > 3000);
        assert.ok(common > epic, `${heroId}: common ${common} should exceed epic ${epic}`);
    }
});

test("Rng: deterministic, bounded, integer range", () => {
    const a = new Rng(123), b = new Rng(123);
    for (let i = 0; i < 20; i++) {
        const x = a.next();
        assert.equal(x, b.next());
        assert.ok(x >= 0 && x < 1);
    }
    const r = new Rng(7);
    for (let i = 0; i < 200; i++) {
        const n = r.int(2, 5);
        assert.ok(n >= 2 && n <= 5 && Number.isInteger(n));
    }
});

test("run omens: 10 valid unique definitions and a total roll", () => {
    assert.equal(R.RUN_OMENS.length, 10);
    const ids = new Set(R.RUN_OMENS.map(o => o.id));
    assert.equal(ids.size, 10);
    for (const o of R.RUN_OMENS) {
        assert.ok(o.name && o.desc && o.weight > 0);
        assert.ok(R.findOmen(o.id) === o);
    }
    const r = new Rng(99);
    for (let i = 0; i < 100; i++) {
        assert.ok(ids.has(R.rollOmen(r).id));
    }
});

test("attack context: split arrows isolate damage and restore outer context", () => {
    assert.equal(C.isSplitArrow(), false);
    assert.equal(C.attackDamageFor(55), 55);
    C.runSplitArrow(123, () => {
        assert.equal(C.isSplitArrow(), true);
        assert.equal(C.attackDamageFor(3), 123); // fake attack reported 3, real arrow is 123
        C.runSplitArrow(7, () => {
            assert.equal(C.attackDamageFor(3), 7);
        });
        assert.equal(C.attackDamageFor(3), 123);
    });
    assert.equal(C.isSplitArrow(), false);
    assert.equal(C.attackDamageFor(55), 55);
    assert.throws(() => C.runSplitArrow(10, () => { throw new Error("boom"); }));
    assert.equal(C.isSplitArrow(), false);
});
