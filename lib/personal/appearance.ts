export const themes = ["dark", "light"] as const;
export type Theme = (typeof themes)[number];

export const accentPresets = [
  { value: "#a3e635", label: "Verde-limão" },
  { value: "#10b981", label: "Esmeralda" },
  { value: "#3b82f6", label: "Azul" },
  { value: "#8b5cf6", label: "Violeta" },
  { value: "#ec4899", label: "Rosa" },
  { value: "#f97316", label: "Laranja" },
] as const;

export const cardOpacityRange = { min: 40, max: 100 } as const;

export const defaultAppearance = {
  theme: "dark" as Theme,
  accent_color: accentPresets[0].value as string,
  card_opacity: 100,
};

/** Card surfaces of each theme; keep in sync with `--card` in app/globals.css. */
export const themeCardColor: Record<Theme, string> = { light: "#ffffff", dark: "#1a2b22" };

const hexColor = /^#[\da-f]{6}$/i;

function channels(hex: string) {
  return [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16));
}

function luminance(hex: string) {
  const [r, g, b] = channels(hex).map((value) => {
    const channel = value / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(first: string, second: string) {
  const [lighter, darker] = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (lighter + 0.05) / (darker + 0.05);
}

/** Black or white, whichever reads better on top of the accent color. */
export function textOnAccent(accent: string) {
  return contrastRatio(accent, "#000000") >= contrastRatio(accent, "#ffffff") ? "#000000" : "#ffffff";
}

function mix(color: string, target: string, amount: number) {
  const from = channels(color);
  const to = channels(target);
  return "#" + from.map((value, index) => Math.round(value + (to[index] - value) * amount)
    .toString(16).padStart(2, "0")).join("");
}

/**
 * The accent adjusted for use as text on the theme's cards: darkened on light cards and lightened on dark
 * cards in small steps until it reaches the requested contrast.
 */
export function readableAccent(accent: string, theme: Theme, minimum = 4.5) {
  const background = themeCardColor[theme];
  const target = theme === "light" ? "#000000" : "#ffffff";
  for (let step = 0; step <= 20; step++) {
    const candidate = mix(accent.toLowerCase(), target, step / 20);
    if (contrastRatio(candidate, background) >= minimum) return candidate;
  }
  return target;
}

export function isPresetAccent(accent: string) {
  return accentPresets.some(({ value }) => value === accent.toLowerCase());
}

export function isHexColor(value: string) {
  return hexColor.test(value);
}
