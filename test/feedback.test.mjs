import { test } from "node:test";
import assert from "node:assert/strict";
import { parseFeedbackInput, FEEDBACK_MAX_TEXT } from "../app/_lib/feedback.ts";

const base = () => ({
  rating: "up",
  mode: "serious",
  vehicle: { make: "Honda", model: "S2000", year: "2004" },
});

test("accepts a minimal thumbs-up", () => {
  assert.deepEqual(parseFeedbackInput(base()), {
    rating: "up",
    text: "",
    mode: "serious",
    vehicle: { make: "Honda", model: "S2000", year: "2004" },
  });
});

test("trims text and treats whitespace-only as empty", () => {
  assert.equal(parseFeedbackInput({ ...base(), text: "   " }).text, "");
  assert.equal(parseFeedbackInput({ ...base(), text: "  great  " }).text, "great");
});

test("rejects text over 500 chars", () => {
  assert.equal(FEEDBACK_MAX_TEXT, 500);
  assert.equal(parseFeedbackInput({ ...base(), text: "a".repeat(501) }), null);
  assert.notEqual(parseFeedbackInput({ ...base(), text: "a".repeat(500) }), null);
});

test("rejects bad rating or mode", () => {
  assert.equal(parseFeedbackInput({ ...base(), rating: "meh" }), null);
  assert.equal(parseFeedbackInput({ ...base(), mode: "spicy" }), null);
});

test("defaults missing vehicle fields to empty strings and truncates to 60", () => {
  assert.deepEqual(parseFeedbackInput({ ...base(), vehicle: {} }).vehicle, {
    make: "",
    model: "",
    year: "",
  });
  const long = parseFeedbackInput({ ...base(), vehicle: { make: "x".repeat(80) } });
  assert.equal(long.vehicle.make.length, 60);
});

test("rejects non-objects", () => {
  assert.equal(parseFeedbackInput(null), null);
  assert.equal(parseFeedbackInput("hi"), null);
  assert.equal(parseFeedbackInput([]), null);
});

test("ignores extra fields", () => {
  const result = parseFeedbackInput({ ...base(), ip: "1.2.3.4", listing: "full listing text" });
  assert.equal("ip" in result, false);
  assert.equal("listing" in result, false);
});
