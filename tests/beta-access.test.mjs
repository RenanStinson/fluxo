import assert from "node:assert/strict";
import test from "node:test";
import { featureReleases } from "../lib/feature-releases.ts";
import { releasedFeature, commentInput } from "../lib/beta/model.ts";

test("all accounts follow the same release stages and keep access after Beta", (t) => {
  const id = "FLX-01";
  const original = featureReleases[id];
  t.after(() => { featureReleases[id] = original; });
  featureReleases[id] = "beta";
  assert.equal(releasedFeature(id)?.id, id);
  assert.equal(releasedFeature("FLX-02")?.id, "FLX-02");
  assert.equal(releasedFeature("FLX-03")?.id, "FLX-03");
  assert.equal(releasedFeature("FLX-04")?.id, "FLX-04");
  assert.equal(releasedFeature("FLX-05")?.id, "FLX-05");
  assert.equal(releasedFeature("FLX-06")?.id, "FLX-06");
  assert.equal(releasedFeature("FLX-07")?.id, "FLX-07");
  assert.equal(releasedFeature("FLX-08")?.id, "FLX-08");
  assert.equal(releasedFeature("FLX-09")?.id, "FLX-09");
  assert.equal(releasedFeature("FLX-10")?.id, "FLX-10");
  assert.equal(releasedFeature("FLX-11")?.id, "FLX-11");
  assert.equal(releasedFeature("FLX-13")?.id, "FLX-13");
  for (const value of ["FLX-12", "FLX-14", "FLX-15", "FLX-99", "constructor", "__proto__", null, [id]]) {
    assert.equal(releasedFeature(value), null);
  }
  featureReleases[id] = "stable";
  assert.equal(releasedFeature(id)?.id, id);
  for (const stage of ["suspended", "development", "backlog"]) {
    featureReleases[id] = stage;
    assert.equal(releasedFeature(id), null);
  }
});

test("only the reviewed comment text is accepted, without any supplied account or feature", () => {
  assert.deepEqual(commentInput.parse({ body: "  Olá!  ", user_id: "other", feature_id: "FLX-04" }), { body: "Olá!" });
  assert.equal(commentInput.safeParse({ body: "x".repeat(500) }).success, true);
  for (const body of ["", " \t\n", "x".repeat(501), null]) {
    assert.equal(commentInput.safeParse({ body }).success, false);
  }
});
