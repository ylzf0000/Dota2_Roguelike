const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const B = path.join(__dirname, ".build");
const { Rng } = require(path.join(B, "rng.js"));
const S = require(path.join(B, "skills.js"));

test("skill catalogue: 36 unique skills = 12 signature (4 per hero) + 24 cross-hero", () => {
  assert.equal(S.SKILLS.length, 36);
  assert.equal(S.MAX_SKILL_SLOTS, 4);
  assert.equal(S.MAX_SKILL_LEVEL, 4);
  assert.equal(S.MAX_SKILL_CARDS_PER_OFFER, 2);
  assert.equal(S.SIGNATURE_SKILL_WEIGHT, 3);

  const ids = new Set(S.SKILLS.map(s => s.id));
  assert.equal(ids.size, 36);
  const own = {"sniper": 0, "juggernaut": 0, "phantom_assassin": 0};
  let generic = 0;
  for (const s of S.SKILLS) {
    assert.ok(s.id.startsWith("skill_"), s.id);
    assert.ok(s.abilityName && s.name && s.desc, s.id);
    assert.ok(s.icon.startsWith("s2r://"), s.id);
    assert.ok(s.kind === "active" || s.kind === "passive", s.id);
    if (s.kind === "active") assert.ok(s.target === "none" || s.target === "point" || s.target === "target", s.id);
    else assert.equal(s.target, undefined, s.id);
    assert.ok(Array.isArray(s.tags) && s.tags.length > 0, s.id);
    assert.equal(s.desc.includes("减攻速") || s.desc.includes("易伤"), false, s.id + " must stay pure-positive");
    if (s.hero) own[s.hero] += 1;
    else generic += 1;
  }
  assert.deepEqual(own, {"sniper": 4, "juggernaut": 4, "phantom_assassin": 4});
  assert.equal(generic, 24);
  assert.equal(S.findSkill("skill_lina_dragon_slave").abilityName, "lina_dragon_slave");
  assert.equal(S.findSkillByAbility("axe_counter_helix").name, "反击螺旋");
  assert.ok(S.isSkillId("skill_sven_storm_bolt"));
  assert.ok(S.isSkillId("skill_crystal_maiden_crystal_nova"));
  assert.ok(S.isSkillId("skill_dragon_knight_breathe_fire"));
  assert.ok(S.isSkillId("skill_tidehunter_kraken_shell"));
  assert.equal(S.isSkillId("damage"), false);
});

test("supply offer: wave 1 guarantees >=1 skill card, max 2 skills + >=1 upgrade card", () => {
  for (let seed = 1; seed <= 80; seed++) {
    const cards = S.rollSupplyOffer({
      upgradeLevels: {},
      ownedSkills: [],
      heroId: "phantom_assassin",
      wave: 1,
      drought: 0,
      rng: new Rng(seed),
    });
    assert.equal(cards.length, 3);
    const skills = cards.filter(c => c.kind === "skill");
    const upgrades = cards.filter(c => c.kind === "upgrade");
    assert.ok(skills.length >= 1 && skills.length <= 2, "seed " + seed + " skills=" + skills.length);
    assert.ok(upgrades.length >= 1);
    assert.equal(new Set(cards.map(c => c.id)).size, 3);
  }
});

test("supply offer: 2 skill-less offers in a row force a skill card next wave", () => {
  for (let seed = 1; seed <= 50; seed++) {
    const cards = S.rollSupplyOffer({
      upgradeLevels: {},
      ownedSkills: [],
      heroId: "juggernaut",
      wave: 5,
      drought: 2,
      rng: new Rng(seed),
    });
    assert.ok(S.offerHasSkillCard(cards), "drought>=2 must force a skill card, seed " + seed);
    assert.ok(cards.filter(c => c.kind === "upgrade").length >= 1);
  }
});

test("supply offer: signature skills get ~3x weight (about 1/3 of skill cards)", () => {
  let ownHits = 0, totalSkills = 0;
  for (let seed = 1; seed <= 3000; seed++) {
    const cards = S.rollSupplyOffer({
      upgradeLevels: {},
      ownedSkills: [],
      heroId: "phantom_assassin",
      wave: 4,
      drought: 0,
      rng: new Rng(seed),
    });
    for (const c of cards) {
      if (c.kind !== "skill") continue;
      totalSkills++;
      if (c.skillDef.hero === "phantom_assassin") ownHits++;
    }
  }
  const share = ownHits / totalSkills;
  // 4 own x3 = 12 weight vs 24 generic x(0.75..0.9) => roughly 35-40%.
  assert.ok(share > 0.25 && share < 0.5, "own skill share was " + share + " (" + ownHits + "/" + totalSkills + ")");
});

test("supply offer: owned skills upgrade up to Lv4 and never appear when maxed", () => {
  const owned = S.SKILLS.slice(0, 4).map(s => ({ id: s.id, level: 3 }));
  for (let seed = 1; seed <= 100; seed++) {
    const cards = S.rollSupplyOffer({
      upgradeLevels: {},
      ownedSkills: owned,
      heroId: "sniper",
      wave: 8,
      drought: 2,
      rng: new Rng(seed),
      favoredTags: [],
    });
    for (const c of cards) {
      if (c.kind !== "skill") continue;
      if (owned.some(o => o.id === c.id)) {
        assert.equal(c.level, 3);
        assert.equal(c.maxLevel, 4);
      }
    }
  }
  const maxed = S.SKILLS.slice(0, 4).map(s => ({ id: s.id, level: 4 }));
  for (let seed = 1; seed <= 60; seed++) {
    const cards = S.rollSupplyOffer({
      upgradeLevels: {},
      ownedSkills: maxed,
      heroId: "sniper",
      wave: 9,
      drought: 2,
      rng: new Rng(seed),
    });
    for (const c of cards) {
      if (c.kind === "skill") assert.equal(maxed.some(o => o.id === c.id), false, "maxed skill offered: " + c.id);
    }
  }
});

test("supply offer: full 4 slots marks new skills as needsReplace", () => {
  const owned = S.SKILLS.slice(0, 4).map(s => ({ id: s.id, level: 1 }));
  let sawNew = false;
  for (let seed = 1; seed <= 80; seed++) {
    const cards = S.rollSupplyOffer({
      upgradeLevels: {},
      ownedSkills: owned,
      heroId: "sniper",
      wave: 6,
      drought: 2,
      rng: new Rng(seed),
    });
    for (const c of cards) {
      if (c.kind === "skill" && c.level === 0) {
        sawNew = true;
        assert.equal(c.needsReplace, true);
      }
    }
  }
  assert.ok(sawNew, "full slots should still occasionally offer replaceable new skills");
});

test("applySkillPick: fills slots, upgrades duplicates, replaces when full", () => {
  let owned = [];
  owned = S.applySkillPick(owned, "skill_sven_storm_hammer");
  assert.equal(owned.length, 1);
  assert.equal(owned[0].level, 1);
  owned = S.applySkillPick(owned, "skill_sven_storm_hammer");
  assert.equal(owned.length, 1);
  assert.equal(owned[0].level, 2);
  for (const id of ["skill_lina_dragon_slave", "skill_antimage_blink", "skill_riki_smoke_screen"]) {
    owned = S.applySkillPick(owned, id);
  }
  assert.equal(owned.length, 4);
  // No replacement target -> no change (server will ask the player to choose).
  const unchanged = S.applySkillPick(owned, "skill_zuus_arc_lightning");
  assert.equal(unchanged.length, 4);
  assert.equal(unchanged.some(s => s.id === "skill_zuus_arc_lightning"), false);
  // Replace the second slot; new skill starts at Lv1.
  const replaced = S.applySkillPick(owned, "skill_zuus_arc_lightning", "skill_lina_dragon_slave");
  assert.equal(replaced.length, 4);
  const added = replaced.find(s => s.id === "skill_zuus_arc_lightning");
  assert.ok(added);
  assert.equal(added.level, 1);
  assert.equal(replaced.some(s => s.id === "skill_lina_dragon_slave"), false);
});

test("supply offer: all upgrades maxed still produces usable cards", () => {
  const U = require(path.join(B, "upgrades.js"));
  const maxed = {};
  for (const u of U.UPGRADES) maxed[u.id] = u.maxLevel;
  const cards = S.rollSupplyOffer({
    upgradeLevels: maxed,
    ownedSkills: [],
    heroId: "sniper",
    wave: 20,
    drought: 0,
    rng: new Rng(7),
  });
  assert.ok(cards.length >= 2);
  assert.equal(cards.filter(c => c.kind === "skill").length <= 2, true);
});