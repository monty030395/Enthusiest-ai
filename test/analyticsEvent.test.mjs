import { test } from "node:test";
import assert from "node:assert/strict";
import { stripQuery } from "../app/_lib/analyticsEvent.ts";

test("drops the query string so shared listing text never reaches analytics", () => {
  const event = {
    type: "pageview",
    url: "https://www.motormind.nz/share-target?title=S2000&text=Seller%20phone%20021&url=https%3A%2F%2Fwww.trademe.co.nz%2F123",
  };
  assert.deepEqual(stripQuery(event), { type: "pageview", url: "https://www.motormind.nz/share-target" });
});

test("drops the hash too", () => {
  assert.equal(stripQuery({ type: "pageview", url: "https://www.motormind.nz/garage#abc" }).url, "https://www.motormind.nz/garage");
});

test("leaves a plain path alone", () => {
  assert.equal(stripQuery({ type: "pageview", url: "https://www.motormind.nz/privacy" }).url, "https://www.motormind.nz/privacy");
});

test("keeps other event fields", () => {
  assert.deepEqual(stripQuery({ type: "event", url: "https://www.motormind.nz/?rec=1" }), {
    type: "event",
    url: "https://www.motormind.nz/",
  });
});
