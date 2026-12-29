import assert from "node:assert/strict";
import { test } from "node:test";
import { createUsageTracker, usageSection } from "../src/lib/club-usage.ts";
function tracker() { let n = 0; return createUsageTracker(() => String(++n)); }
test("route allowlist rejects demo and removes query/hash/trailing slash", () => {
  assert.equal(usageSection("/club-mock"), null);
  assert.equal(usageSection("/mi-club/unknown"), null);
  assert.equal(usageSection("/mi-club/wallet/?a=1#x"), "wallet");
});
test("initial open/view, remount and refresh do not duplicate; A/B/A records views", () => {
  const t = tracker();
  assert.deepEqual(t.observe("a", "home", true).map(e => e.kind), ["open", "view"]);
  assert.deepEqual(t.observe("a", "home", true), []);
  assert.deepEqual(t.observe("a", "wallet", true).map(e => e.kind), ["view"]);
  assert.deepEqual(t.observe("a", "home", true).map(e => e.kind), ["view"]);
});
test("hidden routes and unresolved sessions do not count; only final visible route is recorded", () => {
  const t = tracker();
  assert.deepEqual(t.observe(null, "home", true), []);
  assert.deepEqual(t.observe("a", "home", false), []);
  assert.deepEqual(t.observe("a", "word", false), []);
  assert.deepEqual(t.observe("a", "wallet", true).map(e => [e.kind, e.section]), [["open", "wallet"], ["view", "wallet"]]);
  assert.deepEqual(t.observe("a", "wallet", false), []);
  assert.deepEqual(t.observe("a", "wallet", true), []);
});
test("identity changes and logout reset opens without reusing event identifiers", () => {
  const t = tracker(), first = t.observe("a", "home", true);
  const second = t.observe("b", "home", true);
  assert.equal(second.length, 2); assert.notEqual(first[0].eventId, second[0].eventId);
  t.observe(null, null, true);
  assert.equal(t.identity(), null);
  assert.equal(t.observe("a", "home", true).length, 2);
});
test("unknown routes do not consume the initial open", () => {
  const t = tracker(); assert.deepEqual(t.observe("a", null, true), []);
  assert.equal(t.observe("a", "home", true).length, 2);
});
test("returning to the same document on another Caracas day records presence without a false opening", () => {
  let now = new Date('2026-12-28T03:59:59Z'), n = 0;
  const t = createUsageTracker(() => String(++n), () => now);
  assert.equal(t.observe('a', 'home', true).length, 2);
  now = new Date('2026-12-28T04:00:00Z');
  assert.deepEqual(t.observe('a', 'home', true).map(e => e.kind), ['view']);
  assert.deepEqual(t.observe('a', 'home', true), []);
});

