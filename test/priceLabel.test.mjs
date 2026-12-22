import { test } from "node:test";
import assert from "node:assert/strict";
import { fixPriceLabel, SUSPICIOUSLY_CHEAP } from "../app/_lib/priceLabel.ts";

const HILUX = "The price is suspiciously low for a 2017 Hilux SR5, indicating potential undisclosed issues or a scam.";

test("a price called suspiciously low is never labelled Overpriced", () => {
  assert.equal(fixPriceLabel("Overpriced", HILUX), SUSPICIOUSLY_CHEAP);
  assert.equal(fixPriceLabel("Fair", HILUX), SUSPICIOUSLY_CHEAP);
  assert.equal(fixPriceLabel("Underpriced", HILUX), SUSPICIOUSLY_CHEAP);
  assert.equal(fixPriceLabel("Overpriced", "At $9,900 this is suspiciously cheap."), SUSPICIOUSLY_CHEAP);
  assert.equal(fixPriceLabel("Overpriced", "Unusually low price for the spec."), SUSPICIOUSLY_CHEAP);
  assert.equal(fixPriceLabel("Overpriced", "This price is too good to be true."), SUSPICIOUSLY_CHEAP);
});

test("low kms, or a denial, is not a low price", () => {
  for (const reason of [
    "The price reflects its low mileage and NZ new status, which are desirable traits.",
    "The price leans on suspiciously low mileage that nobody has verified.",
    "The price leans on suspiciously low, unverified kms.",
    "The asking price is high and the suspiciously low odometer doesn't justify it.",
    "The price isn't suspiciously low, just optimistic.",
    "The price is not unusually low for this model.",
    "Steep price. Running costs are surprisingly low.",
  ]) {
    assert.equal(fixPriceLabel("Overpriced", reason), "Overpriced", reason);
  }
});

test("no asking price stays that way", () => {
  assert.equal(fixPriceLabel("No Price Listed", HILUX), "No Price Listed");
});

test("ordinary reasons from saved results keep their label", () => {
  for (const [label, reason] of [
    ["Overpriced", "The price is steep for an R33 with 190,000km, even with the desirable RB25DET and manual combo."],
    ["Overpriced", "The asking price is on the high side for a V36 Skyline with this mileage, likely due to dealer markup."],
    ["Premium Justified", "Low mileage and well-preserved condition with tasteful mods justify a premium in the current market."],
    ["Fair", "The price is firm due to the seller's urgency, but it's in line with the market for a well-maintained NZ new example."],
  ]) {
    assert.equal(fixPriceLabel(label, reason), label);
  }
});
