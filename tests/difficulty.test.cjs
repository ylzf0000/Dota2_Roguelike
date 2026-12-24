// Pure logic tests for difficulty tiers.
const test = require("node:test");
const assert = require("node:assert/strict");
const { DIFFICULTIES, defaultDifficulty, difficultyRamp, findDifficulty } = require("./.build/difficulty.js");

test("three difficulty tiers exist and default is normal", () => {
    assert.equal(DIFFICULTIES.length, 3);
    assert.deepEqual(DIFFICULTIES.map((d) => d.id), ["normal", "hard", "nightmare"]);
    assert.equal(defaultDifficulty().id, "normal");
    assert.equal(findDifficulty("hard").name, "困难");
    assert.equal(findDifficulty("nope"), undefined);
});

test("difficulty scales enemies monotonically (purely harder, never weaker)", () => {
    const keys = ["hpMult", "dmgMult", "eliteHpMult", "bossHpMult", "miniBossHpMult", "eliteCap"];
    for (let i = 0; i < DIFFICULTIES.length; i++) {
        const d = DIFFICULTIES[i];
        assert.ok(d.name.length > 0 && d.desc.length > 0 && d.icon.length > 0);
        for (const k of keys) assert.ok(typeof d[k] === "number" && d[k] > 0, d.id + "." + k);
        if (i > 0) {
            const prev = DIFFICULTIES[i - 1];
            for (const k of keys) assert.ok(d[k] >= prev[k], d.id + "." + k + " should not drop below " + prev.id);
        }
    }
});

test("difficulty numbers stay positive (no negative effects)", () => {
    for (const d of DIFFICULTIES) {
        assert.ok(d.hpMult > 1 && d.dmgMult > 1);
        assert.ok(d.desc.indexOf("-") < 0 && d.desc.indexOf("降低") < 0);
    }
});

test("difficulty ramps in linearly from 25% at wave 1 to 100% at wave 12+", () => {
    assert.equal(difficultyRamp(1), 0.25);
    assert.equal(difficultyRamp(12), 1);
    assert.equal(difficultyRamp(20), 1);
    for (let w = 2; w <= 20; w++) {
        assert.ok(difficultyRamp(w) >= difficultyRamp(w - 1));
    }
});