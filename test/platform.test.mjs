import { test } from "node:test";
import assert from "node:assert/strict";
import { detectPlatform, shortcutShareUrl } from "../app/_lib/platform.ts";

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";
const IPHONE_CHROME = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0 Mobile/15E148 Safari/604.1";
const IPAD_DESKTOP_MODE = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15";
const ANDROID = "Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36";
const WINDOWS = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";

test("iPhone Safari is ios", () => {
  assert.deepEqual(detectPlatform({ userAgent: IPHONE, maxTouchPoints: 5, standalone: false }), { os: "ios", installed: false });
});

test("Chrome on iPhone is still ios — the Shortcut works from any app", () => {
  assert.equal(detectPlatform({ userAgent: IPHONE_CHROME, maxTouchPoints: 5, standalone: false }).os, "ios");
});

test("an iPad asking for the desktop site reports a Mac but has touch", () => {
  assert.equal(detectPlatform({ userAgent: IPAD_DESKTOP_MODE, maxTouchPoints: 5, standalone: false }).os, "ios");
});

test("a real Mac has no touch points and is desktop", () => {
  assert.equal(detectPlatform({ userAgent: IPAD_DESKTOP_MODE, maxTouchPoints: 0, standalone: false }).os, "desktop");
});

test("Android phone", () => {
  assert.deepEqual(detectPlatform({ userAgent: ANDROID, maxTouchPoints: 5, standalone: false }), { os: "android", installed: false });
});

test("opened from the home screen counts as installed", () => {
  assert.equal(detectPlatform({ userAgent: ANDROID, maxTouchPoints: 5, standalone: true }).installed, true);
});

test("Windows is desktop", () => {
  assert.equal(detectPlatform({ userAgent: WINDOWS, maxTouchPoints: 0, standalone: false }).os, "desktop");
});

test("the Shortcut opens the share target with the link in the text field", () => {
  assert.equal(
    shortcutShareUrl("https://www.motormind.nz"),
    "https://www.motormind.nz/share-target?text="
  );
});
