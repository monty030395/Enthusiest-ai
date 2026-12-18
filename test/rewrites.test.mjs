import { test } from "node:test";
import assert from "node:assert/strict";
import nextConfig from "../next.config.ts";

// Rewrites, not redirects: a redirect would turn /ig into / before the
// analytics script runs, and the visit would lose its source.
test("the bio links show the home page without changing the address", async () => {
  assert.equal(typeof nextConfig.rewrites, "function");
  assert.deepEqual(await nextConfig.rewrites(), [
    { source: "/ig", destination: "/" },
    { source: "/tt", destination: "/" },
    { source: "/yt", destination: "/" },
  ]);
  assert.equal(nextConfig.redirects, undefined);
});
