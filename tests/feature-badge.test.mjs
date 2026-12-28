import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import { featureReleases, featureStage } from "../lib/feature-releases.ts";

// Node strips types from .ts but needs a JSX transform for the two UI modules.
const hooks = registerHooks({
  load(url, context, nextLoad) {
    if (!url.endsWith(".tsx")) return nextLoad(url, context);
    const { source } = nextLoad(url, { ...context, format: "module" });
    const { outputText } = ts.transpileModule(Buffer.from(source).toString(), {
      compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    });
    return { format: "module", source: outputText };
  },
});
const { FeatureBadge } = await import("../components/feature-badge.tsx").finally(() => hooks.deregister());

test("one release state controls the Beta text at each access point and destination", (t) => {
  const feature = "FLX-04";
  const original = featureStage(feature);
  t.after(() => { featureReleases[feature] = original; });
  const points = ["menu", "shortcut", "card", "button", "heading"];
  const render = () => renderToStaticMarkup(h("main", null,
    ...points.map((point) => h(point === "heading" ? "h2" : point === "button" ? "button" : "a",
      { key: point, id: point }, "Simular compra ", h(FeatureBadge, { feature }))),
    h("h1", null, "Visão geral", h(FeatureBadge)),
  ));

  featureReleases[feature] = "beta";
  const markup = render();
  for (const point of points) {
    assert.match(markup, new RegExp(`id="${point}">Simular compra <span [^>]*data-feature="FLX-04"[^>]*>Beta<`));
  }
  assert.equal(markup.match(/em teste/g)?.length, points.length);
  assert.match(markup, /<h1>Visão geral<\/h1>/);
  for (const stage of ["stable", "backlog", "development", "suspended"]) {
    featureReleases[feature] = stage;
    assert.doesNotMatch(render(), /Beta|data-slot="badge"/);
  }
});
