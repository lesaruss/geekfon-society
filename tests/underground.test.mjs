import { test } from "node:test";
import assert from "node:assert/strict";
import { UG, easternDay, voteWeight, creditSeconds, checkVote, checkSubmit, movement, shuffled } from "../lib/underground.ts";

const base = { isMember: true, isOwnSong: false, songLive: true, listenedSeconds: 30, alreadyVotedToday: false, votesUsedToday: 0 };

test("a member who listened 30 seconds can vote", () => assert.deepEqual(checkVote(base), { ok: true }));
test("no vote without 30 seconds of listening", () => assert.equal(checkVote({ ...base, listenedSeconds: 29 }).code, "need-listen"));
test("never your own song", () => assert.equal(checkVote({ ...base, isOwnSong: true }).code, "own-song"));
test("one vote per song per day", () => assert.equal(checkVote({ ...base, alreadyVotedToday: true }).code, "already-voted"));
test("ten votes a day", () => {
  assert.deepEqual(checkVote({ ...base, votesUsedToday: 9 }), { ok: true });
  assert.equal(checkVote({ ...base, votesUsedToday: 10 }).code, "out-of-votes");
});
test("non-members cannot vote", () => assert.equal(checkVote({ ...base, isMember: false }).code, "not-member"));

test("new members' votes weigh 0 for 7 days", () => {
  const now = new Date("2027-01-10T12:00:00Z");
  assert.equal(voteWeight(new Date("2027-01-05T12:00:00Z"), now), 0);
  assert.equal(voteWeight(new Date("2027-01-03T12:00:00Z"), now), 1);
  assert.equal(voteWeight(null, now), 0);
});

test("listening credit never beats the clock", () => {
  const start = new Date("2027-01-10T12:00:00Z");
  assert.equal(creditSeconds(300, start, new Date("2027-01-10T12:00:20Z")), 20);
  assert.equal(creditSeconds(25, start, new Date("2027-01-10T12:05:00Z")), 25);
  assert.equal(creditSeconds(NaN, start, new Date("2027-01-10T12:05:00Z")), 0);
});

test("days reset at midnight Eastern", () => {
  assert.equal(easternDay(new Date("2027-01-11T04:59:00Z")), "2027-01-10");
  assert.equal(easternDay(new Date("2027-01-11T05:00:00Z")), "2027-01-11");
});

const sub = { isMember: true, isRosterArtist: false, activeCount: 0, lastSubmittedAt: null, ownsRights: true, madeWith: "ai", durationSec: 180, now: new Date("2027-01-10T12:00:00Z") };
test("a member can submit", () => assert.deepEqual(checkSubmit(sub), { ok: true }));
test("roster artists stay out", () => assert.equal(checkSubmit({ ...sub, isRosterArtist: true }).ok, false));
test("three active songs at most", () => assert.equal(checkSubmit({ ...sub, activeCount: UG.maxActive }).ok, false));
test("one new song a week", () => {
  assert.equal(checkSubmit({ ...sub, lastSubmittedAt: new Date("2027-01-05T12:00:00Z") }).ok, false);
  assert.equal(checkSubmit({ ...sub, lastSubmittedAt: new Date("2027-01-03T11:00:00Z") }).ok, true);
});
test("songs run 1 to 8 minutes", () => {
  assert.equal(checkSubmit({ ...sub, durationSec: 59 }).ok, false);
  assert.equal(checkSubmit({ ...sub, durationSec: 481 }).ok, false);
});
test("label required", () => assert.equal(checkSubmit({ ...sub, madeWith: "robot" }).ok, false));

test("movement arrows", () => {
  assert.deepEqual(movement(3, null), { kind: "new", by: 0 });
  assert.deepEqual(movement(3, 7), { kind: "up", by: 4 });
  assert.deepEqual(movement(9, 7), { kind: "down", by: 2 });
});
test("shuffle keeps every song once", () => {
  const s = shuffled([1, 2, 3, 4, 5, 6], 42);
  assert.deepEqual([...s].sort(), [1, 2, 3, 4, 5, 6]);
  assert.deepEqual(shuffled([1, 2, 3, 4, 5, 6], 42), s);
});
