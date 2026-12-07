import { test } from "node:test";
import assert from "node:assert/strict";
import { fixImportStatus, isJapaneseMake, rewordJdm } from "../app/_lib/importStatus.ts";

test("a European car from Japan is a grey import, not JDM", () => {
  assert.equal(fixImportStatus("JDM Import", "BMW"), "Grey Import");
  assert.equal(fixImportStatus("JDM Import", "Mercedes-Benz"), "Grey Import");
});

test("Japanese makes keep JDM, whatever the casing", () => {
  assert.equal(fixImportStatus("JDM Import", "Nissan"), "JDM Import");
  assert.equal(fixImportStatus("JDM Import", " toyota "), "JDM Import");
  assert.equal(isJapaneseMake("Mitsubishi Motors"), true);
});

test("other statuses and a missing make are left alone", () => {
  assert.equal(fixImportStatus("NZ New", "BMW"), "NZ New");
  assert.equal(fixImportStatus("JDM Import", ""), "JDM Import");
});

test("rewordJdm fixes the phrase everywhere in a result", () => {
  const r = rewordJdm({
    verdict: "Overpriced for a JDM import with rust.",
    flags: [{ detail: "JDM imports often lack history. Any JDM/grey import needs checking." }],
    score: 6,
  });
  assert.equal(r.verdict, "Overpriced for a grey import with rust.");
  assert.equal(r.flags[0].detail, "Grey imports often lack history. Any grey import needs checking.");
  assert.equal(r.score, 6);
});

test("rewordJdm leaves other JDM mentions alone", () => {
  assert.equal(rewordJdm("JDM-spec engine"), "JDM-spec engine");
});
