"use client";

import { Check, Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Slider } from "@/components/ui/slider";
import {
  accentPresets, cardOpacityRange, defaultAppearance, isHexColor, isPresetAccent, textOnAccent, type Theme,
} from "@/lib/personal/appearance";
import { useAppearance } from "./appearance-provider";
import { AppearanceStatus } from "./theme-toggle";

const themeOptions = [
  { value: "dark", label: "Escuro", icon: Moon },
  { value: "light", label: "Claro", icon: Sun },
] as const;

const swatch = "size-8 rounded-full border-2 border-foreground/25 shadow-xs data-[state=checked]:border-foreground"
  + " data-[state=checked]:ring-2 data-[state=checked]:ring-foreground/30 data-[state=checked]:ring-offset-2"
  + " data-[state=checked]:ring-offset-background";

export function AppearanceSettings() {
  const { preferences, update } = useAppearance();
  const accent = preferences.accent_color.toLowerCase();
  const custom = !isPresetAccent(accent);
  const set = (change: Parameters<typeof update>[0]) => update(change, "settings");

  return (
    <div className="space-y-6">
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Tema</legend>
        <RadioGroup value={preferences.theme} onValueChange={(theme) => set({ theme: theme as Theme })}
          className="grid grid-cols-2 gap-2 sm:max-w-xs" aria-label="Tema">
          {themeOptions.map(({ value, label, icon: Icon }) => (
            <Label key={value} htmlFor={`theme-${value}`} className="flex cursor-pointer items-center gap-2 rounded-md border
              px-3 py-2.5 has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-secondary">
              <RadioGroupItem id={`theme-${value}`} value={value} />
              <Icon aria-hidden="true" className="size-4" />
              {label}
            </Label>
          ))}
        </RadioGroup>
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Cor principal</legend>
        <div className="flex flex-wrap items-center gap-3">
          <RadioGroup value={custom ? "" : accent} onValueChange={(value) => set({ accent_color: value })}
            className="flex flex-wrap gap-3" aria-label="Cores predefinidas">
            {accentPresets.map(({ value, label }) => (
              <RadioGroupItem key={value} value={value} aria-label={label} title={label} className={swatch}
                style={{ backgroundColor: value }}
                indicator={<Check aria-hidden="true" className="size-4" style={{ color: textOnAccent(value) }} />} />
            ))}
          </RadioGroup>
          <label title="Cor personalizada" className={"relative grid place-items-center " + swatch
            + " has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50"}
            data-state={custom ? "checked" : "unchecked"}
            style={{ background: custom ? accent
              : "conic-gradient(#ef4444, #eab308, #22c55e, #06b6d4, #3b82f6, #a855f7, #ef4444)" }}>
            <input type="color" aria-label="Cor personalizada" value={accent}
              className="absolute inset-0 size-full cursor-pointer rounded-full opacity-0"
              onChange={(event) => { if (isHexColor(event.target.value)) set({ accent_color: event.target.value.toLowerCase() }); }} />
            {custom && <Check aria-hidden="true" className="pointer-events-none size-4" style={{ color: textOnAccent(accent) }} />}
          </label>
        </div>
        <p className="text-sm text-muted-foreground">
          {custom ? "Cor personalizada" : accentPresets.find(({ value }) => value === accent)?.label}: {accent}
        </p>
      </fieldset>

      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <Label id="card-opacity-label">Transparência dos cards</Label>
          <span className="text-sm font-medium tabular-nums" aria-hidden="true">{preferences.card_opacity}%</span>
        </div>
        <Slider min={cardOpacityRange.min} max={cardOpacityRange.max} step={1} value={[preferences.card_opacity]}
          onValueChange={([card_opacity]) => set({ card_opacity })}
          thumbProps={{
            "aria-labelledby": "card-opacity-label",
            "aria-describedby": "card-opacity-hint",
            "aria-valuetext": `${preferences.card_opacity}% de opacidade`,
          }} />
        <p id="card-opacity-hint" className="text-sm text-muted-foreground">
          Muda apenas o fundo dos cards, de {cardOpacityRange.min}% a {cardOpacityRange.max}%. Textos e valores continuam opacos.
        </p>
        <Button type="button" variant="outline" size="sm" disabled={preferences.card_opacity === defaultAppearance.card_opacity}
          onClick={() => set({ card_opacity: defaultAppearance.card_opacity })}>
          Restaurar padrão
        </Button>
      </div>

      <AppearanceStatus source="settings" />
    </div>
  );
}
