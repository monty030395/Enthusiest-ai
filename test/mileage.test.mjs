import { test } from "node:test";
import assert from "node:assert/strict";
import { parseKm, kmPerYear, fixMileage } from "../app/_lib/mileage.ts";

const YEAR = 2026;
const LOW = { flag: "Unverified Low Mileage", explanation: "x", confidence: "confirmed" };
const HISTORY = {
  flag: "Imported with no documented overseas history",
  explanation: "Low mileage and odometer fraud are risks on imports.",
  confidence: "confirmed",
};
const car = (year, mileage, redFlags = [], questionsToAsk = []) => ({
  vehicle: { year, mileage }, redFlags, questionsToAsk,
});
const titles = (r) => r.redFlags.map((f) => f.flag);

test("reads the ways a mileage gets written", () => {
  assert.equal(parseKm("68,000km"), 68000);
  assert.equal(parseKm("77,000kms"), 77000);
  assert.equal(parseKm("58,500"), 58500);
  assert.equal(parseKm("5,100 km"), 5100);
  assert.equal(parseKm("68k"), 68000);
  assert.equal(parseKm("189K km"), 189000);
  assert.equal(parseKm("189 000 km"), 189000);
  assert.equal(parseKm("100,000 miles"), 160934);
});

test("a mileage it can't trust is null, not a guess", () => {
  assert.equal(parseKm(""), null);
  assert.equal(parseKm("Unknown"), null);
  assert.equal(parseKm(undefined), null);
  assert.equal(parseKm("190"), null); // probably 190,000
});

test("km per year, only for cars old enough to judge", () => {
  assert.equal(Math.round(kmPerYear("2011", "68,000km", YEAR)), 4533);
  assert.equal(Math.round(kmPerYear("2004", "189,000km", YEAR)), 8591);
  assert.equal(kmPerYear("2026", "5,100 km", YEAR), null);
  assert.equal(kmPerYear("2023", "3,000 km", YEAR), null);
  assert.equal(kmPerYear("", "68,000km", YEAR), null);
});

test("flags the 2011 Corolla the model missed, and asks for proof", () => {
  const out = fixMileage(car("2011", "68,000km", [], ["Q1"]), YEAR);
  assert.deepEqual(titles(out), ["Unverified Low Mileage"]);
  assert.equal(out.redFlags[0].confidence, "confirmed");
  assert.match(out.redFlags[0].explanation, /68,000km over 15 years is about 4,500km a year/);
  assert.equal(out.questionsToAsk.length, 2);
  assert.match(out.questionsToAsk[1], /back up the kms/);
});

test("doesn't double up on a flag or question the model already gave", () => {
  const out = fixMileage(car("1998", "77,000", [LOW], ["Can you verify the odometer reading?"]), YEAR);
  assert.deepEqual(titles(out), ["Unverified Low Mileage"]);
  assert.equal(out.questionsToAsk.length, 1);
});

test("drops the false low-kms flag from cars with ordinary kms", () => {
  // Saved results that wrongly carried it, Dec 2026
  for (const [year, km] of [["2004", "189,000km"], ["2006", "214,000km"], ["2004", "218,000km"], ["2004", "186,000km"]]) {
    assert.deepEqual(titles(fixMileage(car(year, km, [HISTORY, LOW]), YEAR)), [HISTORY.flag], `${year} ${km}`);
  }
});

test("keeps other odometer warnings, which can rest on more than low kms", () => {
  const wound = { flag: "Odometer Discrepancy", explanation: "WOF records don't match.", confidence: "confirmed" };
  assert.deepEqual(titles(fixMileage(car("2004", "189,000km", [wound]), YEAR)), ["Odometer Discrepancy"]);
});

test("leaves ordinary, nearly new and unreadable cars alone", () => {
  for (const [year, km] of [["2014", "139,000km"], ["2016", "142,000km"], ["2023", "833 km"], ["2026", "0 km"], ["", ""]]) {
    assert.deepEqual(titles(fixMileage(car(year, km), YEAR)), [], `${year} ${km}`);
  }
  assert.deepEqual(titles(fixMileage(car("", "", [LOW]), YEAR)), ["Unverified Low Mileage"]);
});

test("copes with fields missing from the model's answer", () => {
  assert.deepEqual(fixMileage({}, YEAR), {});
  const out = fixMileage({ vehicle: { year: 2011, mileage: "68,000km" } }, YEAR);
  assert.equal(out.redFlags.length, 1);
});
