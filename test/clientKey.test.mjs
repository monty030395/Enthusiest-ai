import { test } from "node:test";
import assert from "node:assert/strict";
import { clientKey } from "../app/_lib/clientKey.ts";

const req = (xff) =>
  new Request("http://localhost/api/feedback", {
    headers: xff === undefined ? {} : { "x-forwarded-for": xff },
  });

test("same IP gives the same key", () => {
  assert.equal(clientKey(req("203.0.113.7")), clientKey(req("203.0.113.7")));
});

test("uses the first address in x-forwarded-for", () => {
  assert.equal(clientKey(req("203.0.113.7, 10.0.0.1")), clientKey(req("203.0.113.7")));
});

test("different IPs give different keys", () => {
  assert.notEqual(clientKey(req("203.0.113.7")), clientKey(req("203.0.113.8")));
});

test("never contains the IP itself", () => {
  const key = clientKey(req("203.0.113.7"));
  assert.equal(key.includes("203.0.113.7"), false);
  assert.match(key, /^[0-9a-f]{64}$/);
});

test("falls back to anon without an IP", () => {
  assert.equal(clientKey(req(undefined)), "anon");
  assert.equal(clientKey(req("")), "anon");
});
