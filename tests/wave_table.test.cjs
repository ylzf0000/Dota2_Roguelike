// Pure-logic tests for the data-driven wave table: npm test
const test = require("node:test");
const assert = require("node:assert/strict");
const W = require("./.build/wave_table.js");

const firstArchWave = (arch) => {
    for (const def of W.WAVE_TABLE) {
        for (const b of def.batches) {
            const a = b.arch ?? W.defaultArchetype(b.unit);
            if (a === arch) return def.wave;
        }
    }
    return -1;
};

test("wave table: 20 explicit waves with the legacy quota totals (10 + 5*wave)", () => {
    assert.equal(W.WAVE_TABLE.length, 20);
    for (let i = 0; i < 20; i++) {
        const def = W.WAVE_TABLE[i];
        assert.equal(def.wave, i + 1);
        assert.equal(W.totalCount(def), 10 + 5 * (i + 1), "wave " + def.wave + " total");
        assert.ok(def.batches.length >= 3, "wave " + def.wave + " needs batches");
        let lastAt = -1;
        for (const b of def.batches) {
            assert.ok(b.count >= 1, "positive count");
            assert.ok(b.at >= 0, "at >= 0");
            assert.ok(b.at >= lastAt, "batches sorted by time in wave " + def.wave);
            lastAt = b.at;
        }
        assert.ok(W.latestSpawnTime(def) <= 15, "wave " + def.wave + " is too long");
    }
});

test("wave table: every unit is known and every archetype is spawned by wave 7", () => {
    const units = new Set(W.WAVE_UNITS);
    const arches = new Set(["normal", "dasher", "turret", "flyer", "exploder"]);
    for (const def of W.WAVE_TABLE) {
        for (const b of def.batches) {
            assert.ok(units.has(b.unit), "unknown unit " + b.unit + " in wave " + def.wave);
            if (b.arch !== undefined) assert.ok(arches.has(b.arch), "bad arch " + b.arch);
            if (b.arch === "turret") assert.equal(b.unit, W.U.ranged, "turrets reuse the ranged creep");
        }
    }
    assert.equal(W.defaultArchetype(W.U.gnoll), "dasher");
    assert.equal(W.defaultArchetype(W.U.centaur), "dasher");
    assert.equal(W.defaultArchetype(W.U.kobold), "exploder");
    assert.equal(W.defaultArchetype(W.U.harpy), "flyer");
    assert.equal(W.defaultArchetype(W.U.melee), "normal");
    assert.equal(firstArchWave("exploder"), 4);
    assert.equal(firstArchWave("dasher"), 4);
    assert.equal(firstArchWave("flyer"), 6);
    assert.equal(firstArchWave("turret"), 7);
});

test("boss tiers: every 5th wave is a boss, 10/30/50 mini, 20/40/60 final", () => {
    assert.equal(W.bossTierFor(1), "none");
    assert.equal(W.bossTierFor(4), "none");
    assert.equal(W.bossTierFor(5), "normal");
    assert.equal(W.bossTierFor(10), "mini");
    assert.equal(W.bossTierFor(15), "normal");
    assert.equal(W.bossTierFor(20), "final");
    assert.equal(W.bossTierFor(25), "normal");
    assert.equal(W.bossTierFor(30), "mini");
    assert.equal(W.bossTierFor(40), "final");
    assert.equal(W.waveDefFor(5).boss, "normal");
    assert.equal(W.waveDefFor(10).boss, "mini");
    assert.equal(W.waveDefFor(20).boss, "final");
});

test("omen horde scaling: scales every batch, never mutates the source table", () => {
    const w1 = W.waveDefFor(1);
    assert.equal(W.totalCount(w1), 15);
    const zero = W.scaleWaveForOmen(w1, 0);
    assert.equal(zero, w1);
    const doubled = W.scaleWaveForOmen(w1, 100);
    assert.equal(W.totalCount(doubled), 30);
    assert.equal(W.totalCount(w1), 15, "source wave must stay untouched");
    assert.notEqual(doubled, w1);
    // +30%: round(5 * 1.3) = 7 per batch -> 21
    const plus30 = W.scaleWaveForOmen(w1, 30);
    assert.equal(W.totalCount(plus30), 21);
    for (const b of plus30.batches) assert.ok(b.count >= 1);
});

test("endless waves (21+): deterministic, longer, keep boss tiers", () => {
    const w21 = W.waveDefFor(21);
    assert.equal(W.totalCount(w21), 118);
    assert.equal(w21.boss, "none");
    assert.equal(W.totalCount(W.waveDefFor(25)), 150);
    assert.equal(W.waveDefFor(25).boss, "normal");
    assert.equal(W.waveDefFor(30).boss, "mini");
    assert.equal(W.waveDefFor(40).boss, "final");
    // deterministic
    assert.equal(JSON.stringify(w21), JSON.stringify(W.waveDefFor(21)));
    // sorted, positive, valid units
    const units = new Set(W.WAVE_UNITS);
    let lastAt = -1;
    for (const b of w21.batches) {
        assert.ok(b.count >= 1);
        assert.ok(units.has(b.unit), "endless unknown unit " + b.unit);
        assert.ok(b.at >= lastAt);
        lastAt = b.at;
    }
    // endless waves grow
    assert.ok(W.totalCount(W.waveDefFor(30)) > W.totalCount(W.waveDefFor(21)));
});