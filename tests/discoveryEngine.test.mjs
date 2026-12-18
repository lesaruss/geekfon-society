// node --experimental-strip-types --test tests/discoveryEngine.test.mjs
// GFS Session 4 (2026-12-18): New Finds on the air, and the ?src= join source.
import test from "node:test";
import assert from "node:assert/strict";
import { pickedPlayable } from "../lib/newFindsRadio.ts";
import { cleanSource } from "../lib/joinSource.ts";

const row = (over = {}) => ({
  id: "11111111-2222-3333-4444-555555555555",
  artist_name: "Nova Bloom",
  songs: [
    { title: "Rise", kind: "file", path: "gfs-new-talent/2026-12-18/a.mp3" },
    { title: "Glow", kind: "file", path: "gfs-new-talent/2026-12-18/b.wav" },
    { title: "Linked", kind: "link", url: "https://example.com/x" },
  ],
  picked_song_titles: ["Rise", "Linked"],
  picked_durations: { Rise: 201.6 },
  ...over,
});

test("new finds: only ticked, uploaded, measured songs play", () => {
  const out = pickedPlayable([row()]);
  assert.equal(out.length, 1);
  assert.deepEqual(out[0], { id: "nf-11111111-2222-3333-4444-555555555555-0", title: "Rise", artist: "Nova Bloom", path: "2026-12-18/a.mp3", durationSeconds: 202 });
});

test("new finds: a ticked song with no measured length stays off air", () => {
  assert.equal(pickedPlayable([row({ picked_song_titles: ["Glow"] })]).length, 0);
});

test("new finds: lengths outside 20 seconds to 15 minutes stay off air", () => {
  assert.equal(pickedPlayable([row({ picked_durations: { Rise: 5 } })]).length, 0);
  assert.equal(pickedPlayable([row({ picked_durations: { Rise: 1200 } })]).length, 0);
});

test("new finds: [TEST] rows never play", () => {
  assert.equal(pickedPlayable([row({ artist_name: "[TEST] Live upload" })]).length, 0);
  assert.equal(pickedPlayable([row({ artist_name: "  [test] x" })]).length, 0);
});

test("new finds: song ids fit the hearts id rule", () => {
  const [s] = pickedPlayable([row()]);
  assert.match(s.id, /^[A-Za-z0-9_.:-]{1,100}$/);
});

test("join source: cleaned to lowercase letters, digits, - and _", () => {
  assert.equal(cleanSource("TikTok"), "tiktok");
  assert.equal(cleanSource(" UCF Discord "), "ucf-discord");
  assert.equal(cleanSource("ig.story"), "ig-story");
  assert.equal(cleanSource("a<script>"), "ascript");
  assert.equal(cleanSource("x".repeat(60)).length, 40);
  assert.equal(cleanSource(""), null);
  assert.equal(cleanSource("!!!"), null);
  assert.equal(cleanSource(42), null);
  for (const v of ["TikTok", " UCF Discord ", "ig.story", "a-b_c"]) assert.match(cleanSource(v), /^[a-z0-9_-]{1,40}$/);
});
