import { test } from "node:test";
import assert from "node:assert/strict";
import { beltClaim, addBuyerQuestions } from "../app/_lib/buyerQuestions.ts";

test("spots a cambelt or timing belt claim in its usual wordings", () => {
  assert.equal(beltClaim("Cambelt done, runs mint."), "cambelt");
  assert.equal(beltClaim("cam belt and water pump replaced at 150k"), "cambelt");
  assert.equal(beltClaim("New cambelt last year"), "cambelt");
  assert.equal(beltClaim("Timing belt changed 2023"), "timing belt");
  assert.equal(beltClaim("Just had the cambelt done"), "cambelt");
});

test("no claim when there's no belt work, or it's still due", () => {
  assert.equal(beltClaim("Runs mint, new tyres"), null);
  assert.equal(beltClaim("Cambelt due soon, priced to suit"), null);
  assert.equal(beltClaim("Timing chain engine, no cambelt to worry about"), null);
});

test("no claim when the seller already mentions proof", () => {
  assert.equal(beltClaim("Cambelt done at 120k, receipt on file"), null);
  assert.equal(beltClaim("Cambelt replaced, invoice available"), null);
});

test("adds the receipt question when the belt is claimed done", () => {
  const out = addBuyerQuestions({ questions: ["Q1"], listingText: "Cambelt done, runs mint.", label: "Motivated Seller" });
  assert.equal(out[0], "Can you send a photo of the receipt for the cambelt job? No receipt, treat it as not done.");
});

test("asks about money owing on a private sale, not an open dealer one", () => {
  const priv = addBuyerQuestions({ questions: ["Q1"], listingText: "", label: "Motivated Seller" });
  assert.ok(priv.some((q) => /money owing/i.test(q)));
  const dealer = addBuyerQuestions({ questions: ["Q1"], listingText: "", label: "Dealer / Trade Listing" });
  assert.deepEqual(dealer, ["Q1"]);
  const disguised = addBuyerQuestions({ questions: ["Q1"], listingText: "", label: "Dealer Dressed as Private" });
  assert.ok(disguised.some((q) => /money owing/i.test(q)));
});

test("doesn't double up when the model already asked", () => {
  const out = addBuyerQuestions({ questions: ["Is there any finance owing on it?"], listingText: "", label: "Motivated Seller" });
  assert.deepEqual(out, ["Is there any finance owing on it?"]);
  const out2 = addBuyerQuestions({
    questions: ["Do you have the receipt for the cambelt?"],
    listingText: "Cambelt done",
    label: "Dealer / Trade Listing",
  });
  assert.deepEqual(out2, ["Do you have the receipt for the cambelt?"]);
});

test("receipt question first, money owing second, then the model's own", () => {
  const out = addBuyerQuestions({ questions: ["A", "B"], listingText: "Timing belt done", label: "Weekend Warrior" });
  assert.equal(out.length, 4);
  assert.match(out[0], /timing belt job/);
  assert.match(out[1], /money owing/i);
  assert.deepEqual(out.slice(2), ["A", "B"]);
});
