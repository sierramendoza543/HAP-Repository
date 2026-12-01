import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { hgir, growthForHgir, homesVersusLine, annualizedGrowth, median, CURRENT_WINDOW_YEARS } from "../src/lib/score.ts";

test("hgir is symmetric and bounded", () => {
  assert.equal(hgir(0.02, 0.02), 0);
  assert.equal(hgir(0.03, 0), 1);
  assert.equal(hgir(0, 0.03), -1);
  assert.equal(hgir(0, 0), 0);
  assert.ok(Math.abs(hgir(0.05, 0.01) + hgir(0.01, 0.05)) < 1e-12);
});

test("growthForHgir inverts hgir for positive, zero and negative prior growth", () => {
  for (const gp of [0.03, 0.005, -0.004]) {
    for (const t of [-0.8, -0.12, 0, 0.4, 0.9]) {
      const gc = growthForHgir(gp, t);
      assert.ok(Math.abs(hgir(gc, gp) - t) < 1e-9, `gp=${gp} t=${t} gc=${gc}`);
    }
  }
});

test("growthForHgir with zero prior growth returns the zero-growth threshold", () => {
  assert.equal(growthForHgir(0, -0.12), 0);
  assert.equal(hgir(0, 0), 0);
  assert.equal(hgir(-0.001, 0), -1);
});

test("homesVersusLine is zero when growth lands exactly on the line", () => {
  const homesStart = 20000;
  const gPrior = 0.01;
  const cutoff = -0.12;
  const gNeeded = growthForHgir(gPrior, cutoff);
  const homesEnd = homesStart * Math.pow(1 + gNeeded, CURRENT_WINDOW_YEARS);
  assert.ok(Math.abs(homesVersusLine({ homesStart, homesEnd, gPrior, cutoff })) < 1e-6);
  assert.ok(homesVersusLine({ homesStart, homesEnd: homesEnd + 50, gPrior, cutoff }) > 49);
});

test("median handles even and odd lengths", () => {
  assert.equal(median([3, 1, 2]), 2);
  assert.equal(median([4, 1, 2, 3]), 2.5);
});

test("annualizedGrowth", () => {
  assert.ok(Math.abs(annualizedGrowth(100, 121, 2) - 0.1) < 1e-12);
});

test("scoreboards: recomputed HGIR is close to the sheet's, and labels follow the cutoff rule", () => {
  const boards = JSON.parse(readFileSync("data/scoreboards.json", "utf8"));
  const meta = JSON.parse(readFileSync("data/entitlement.json", "utf8")).method;
  for (const b of boards) {
    assert.ok(Math.abs(b.hgirRecomputed - b.hgir) < 0.02, `${b.town}: ${b.hgirRecomputed} vs ${b.hgir}`);
    const carrot = b.hgir >= meta.cutoff;
    assert.equal(b.status === "Carrot", carrot, `${b.town} label`);
  }
  assert.equal(meta.labelMismatches, 0);
  assert.equal(meta.eligibleCount, 601);
});
