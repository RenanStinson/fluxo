import assert from "node:assert/strict";
import test from "node:test";
import {
  accentPresets, contrastRatio, defaultAppearance, isPresetAccent, readableAccent, textOnAccent, themeCardColor,
} from "../lib/personal/appearance.ts";
import { fittedSize } from "../lib/personal/background-image.ts";
import { appearanceInput } from "../lib/personal/model.ts";

function sampleColors() {
  const colors = accentPresets.map(({ value }) => value);
  for (let r = 0; r <= 255; r += 51) {
    for (let g = 0; g <= 255; g += 51) {
      for (let b = 0; b <= 255; b += 51) {
        colors.push("#" + [r, g, b].map((value) => value.toString(16).padStart(2, "0")).join(""));
      }
    }
  }
  return colors;
}

test("starts new accounts in the dark theme with the lime accent", () => {
  assert.deepEqual(defaultAppearance, { theme: "dark", accent_color: "#a3e635", card_opacity: 100 });
  assert.equal(accentPresets.length, 6);
  assert.equal(accentPresets[0].label, "Verde-limão");
  assert.equal(new Set(accentPresets.map(({ value }) => value)).size, 6);
  assert.ok(isPresetAccent("#A3E635"));
  assert.ok(!isPresetAccent("#123456"));
});

test("keeps text on any accent and accent text on the cards legible in both themes", () => {
  for (const color of sampleColors()) {
    assert.ok(contrastRatio(color, textOnAccent(color)) >= 4.5, `text on ${color}`);
    for (const theme of ["dark", "light"]) {
      const text = readableAccent(color, theme);
      assert.ok(contrastRatio(text, themeCardColor[theme]) >= 4.5, `${color} as text in the ${theme} theme`);
    }
  }
  assert.equal(readableAccent("#a3e635", "dark"), "#a3e635");
  assert.notEqual(readableAccent("#a3e635", "light"), "#a3e635");
});

test("accepts only the dark and light themes, any hex color and opacity from 40 to 100", () => {
  const valid = appearanceInput.safeParse({ theme: "light", accent_color: "#ABCDEF", card_opacity: "40" });
  assert.deepEqual(valid.data, { theme: "light", accent_color: "#abcdef", card_opacity: 40 });
  assert.ok(appearanceInput.safeParse({ theme: "dark", accent_color: "#a3e635", card_opacity: "100" }).success);
  for (const invalid of [
    { theme: "system", accent_color: "#a3e635", card_opacity: "100" },
    { theme: "dark", accent_color: "lime", card_opacity: "100" },
    { theme: "dark", accent_color: "#a3e63", card_opacity: "100" },
    { theme: "dark", accent_color: "#a3e635", card_opacity: "39" },
    { theme: "dark", accent_color: "#a3e635", card_opacity: "101" },
    { theme: "dark", accent_color: "#a3e635", card_opacity: "70.5" },
  ]) assert.ok(!appearanceInput.safeParse(invalid).success, JSON.stringify(invalid));
});

test("reduces background images to the size limit while keeping the proportion", () => {
  assert.deepEqual(fittedSize(4032, 3024), { width: 2560, height: 1920 });
  assert.deepEqual(fittedSize(3000, 4000), { width: 1920, height: 2560 });
  assert.deepEqual(fittedSize(1080, 2400), { width: 1080, height: 2400 });
  assert.deepEqual(fittedSize(800, 600), { width: 800, height: 600 });
  assert.deepEqual(fittedSize(10000, 1), { width: 2560, height: 1 });
});
