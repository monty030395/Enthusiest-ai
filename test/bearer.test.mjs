import { test } from "node:test";
import assert from "node:assert/strict";
import { bearerMatches } from "../app/_lib/bearer.ts";

test("matches the exact bearer secret", () => {
  assert.equal(bearerMatches("Bearer s3cret", "s3cret"), true);
});

test("rejects a wrong secret", () => {
  assert.equal(bearerMatches("Bearer wrong", "s3cret"), false);
  assert.equal(bearerMatches("Bearer s3cret-longer", "s3cret"), false);
});

test("rejects a missing header", () => {
  assert.equal(bearerMatches(null, "s3cret"), false);
});

test("never matches when the secret is unset or empty", () => {
  assert.equal(bearerMatches("Bearer ", undefined), false);
  assert.equal(bearerMatches("Bearer ", ""), false);
  assert.equal(bearerMatches("Bearer undefined", undefined), false);
});

test("requires the exact scheme", () => {
  assert.equal(bearerMatches("bearer s3cret", "s3cret"), false);
  assert.equal(bearerMatches("s3cret", "s3cret"), false);
});
