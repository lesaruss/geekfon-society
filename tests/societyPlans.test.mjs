// Founding membership closes Jan 31 2027 11:59 PM Eastern (Sean, 2026-12-05).
import { test } from "node:test";
import assert from "node:assert/strict";
import { foundingOpen, SOCIETY_PLANS, isSocietyPlan } from "../lib/societyPlans.ts";

test("Founding is open through Jan 31 2027 11:59:59 PM Eastern", () => {
  assert.equal(foundingOpen(new Date("2026-12-12T12:00:00-05:00")), true);
  assert.equal(foundingOpen(new Date("2027-01-31T23:59:59-05:00")), true);
});

test("Founding closes at midnight Eastern, Feb 1 2027", () => {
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
