import assert from "node:assert/strict";
import test from "node:test";
import { featureReleases } from "../lib/feature-releases.ts";
import { activePilot, commentInput } from "../lib/beta/model.ts";

test("only registered Beta pilots with an active invitation are eligible", (t) => {
  const id = "FLX-01";
  const original = featureReleases[id];
  t.after(() => { featureReleases[id] = original; });
  featureReleases[id] = "beta";
  assert.equal(activePilot(id, true)?.id, id);
  assert.equal(activePilot(id, false), null);
  for (const value of ["FLX-02", "FLX-99", "constructor", "__proto__", null, [id]]) {
    assert.equal(activePilot(value, true), null);
  }
  for (const stage of ["suspended", "stable", "development", "backlog"]) {
    featureReleases[id] = stage;
    assert.equal(activePilot(id, true), null);
  }
});

test("only the reviewed comment text is accepted, without any supplied account or feature", () => {
  assert.deepEqual(commentInput.parse({ body: "  Olá!  ", user_id: "other", feature_id: "FLX-04" }), { body: "Olá!" });
  assert.equal(commentInput.safeParse({ body: "x".repeat(500) }).success, true);
  for (const body of ["", " \t\n", "x".repeat(501), null]) {
    assert.equal(commentInput.safeParse({ body }).success, false);
  }
});
