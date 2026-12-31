// Society: $11 a month only. Founding is not sold (Sean, 2026-12-31).
import { test } from "node:test";
import assert from "node:assert/strict";
import { foundingOpen, SOCIETY_PLANS, isSocietyPlan, INVITE_BONUS_POINTS } from "../lib/societyPlans.ts";

test("Founding is never on sale", () => {
  assert.equal(foundingOpen(new Date("2026-12-12T12:00:00-05:00")), false); // not sold (Sean 2026-12-31)
  assert.equal(foundingOpen(new Date("2027-01-31T23:59:59-05:00")), false);
});

test("Founding stays closed after its old cutoff", () => {
  assert.equal(foundingOpen(new Date("2027-02-01T00:00:00-05:00")), false);
  assert.equal(foundingOpen(new Date("2027-03-01T12:00:00Z")), false);
});

test("Society prices are $11 a month and $111 once", () => {
  assert.equal(SOCIETY_PLANS["society-monthly"].cents, 1100);
  assert.equal(SOCIETY_PLANS["society-founding"].cents, 11100);
  assert.equal(SOCIETY_PLANS["society-founding"].tier, "founding");
  assert.equal(isSocietyPlan("society-monthly"), true);
  assert.equal(isSocietyPlan("all-access"), false);
});

test("An invite that pays earns 150 points, one song", () => {
  assert.equal(INVITE_BONUS_POINTS, 150);
});
