"use client";

import {
  createContext, startTransition, use, useEffect, useRef, useState, type CSSProperties, type ReactNode,
} from "react";
import { saveAppearance } from "@/lib/personal/actions";
import { readableAccent, textOnAccent } from "@/lib/personal/appearance";
import type { Appearance } from "@/lib/personal/model";

export type AppearanceSource = "header" | "settings";
type SaveStatus = { state: "idle" | "saving" | "saved" | "error"; source?: AppearanceSource };

type AppearanceContextValue = {
  preferences: Appearance;
  update: (change: Partial<Appearance>, source: AppearanceSource) => void;
  status: SaveStatus;
  savedBackgroundUrl?: string;
  setBackgroundPreview: (url: string | undefined) => void;
};

const AppearanceContext = createContext<AppearanceContextValue | null>(null);
const saveDelay = 450;

export function useAppearance() {
  const context = use(AppearanceContext);
  if (!context) throw new Error("useAppearance must be used inside AppearanceProvider");
  return context;
}

function withoutSavedValues(draft: Partial<Appearance>, saved: Appearance) {
  return Object.fromEntries(Object.entries(draft).filter(([key, value]) => saved[key as keyof Appearance] !== value));
}

export function AppearanceProvider({ appearance, backgroundVersion, className, children }: {
  appearance: Appearance;
  backgroundVersion?: string;
  className?: string;
  children: ReactNode;
}) {
  const [draft, setDraft] = useState<Partial<Appearance>>({});
  const [seen, setSeen] = useState(appearance);
  const [status, setStatus] = useState<SaveStatus>({ state: "idle" });
  const [backgroundPreview, setBackgroundPreview] = useState<string>();
  const preferences = { ...appearance, ...draft };

  // A fresh server render carries the stored values: drop the local changes it already reflects.
  if (seen !== appearance) {
    setSeen(appearance);
    setDraft((current) => withoutSavedValues(current, appearance));
  }

  const latest = useRef(preferences);
  const saved = useRef(appearance);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const inFlight = useRef(false);
  const queued = useRef(false);
  const source = useRef<AppearanceSource>("settings");
  const generation = useRef(0);

  useEffect(() => { saved.current = appearance; }, [appearance]);
  useEffect(() => () => clearTimeout(timer.current), []);

  function fail() {
    clearTimeout(timer.current);
    queued.current = false;
    generation.current++;
    latest.current = saved.current;
    setDraft({});
    setStatus({ state: "error", source: source.current });
  }

  function flush() {
    if (inFlight.current) {
      queued.current = true;
      return;
    }
    inFlight.current = true;
    const run = generation.current;
    const values = latest.current;
    const form = new FormData();
    form.set("theme", values.theme);
    form.set("accent_color", values.accent_color);
    form.set("card_opacity", String(values.card_opacity));
    setStatus({ state: "saving", source: source.current });
    startTransition(async () => {
      try {
        const result = await saveAppearance(form);
        if (run !== generation.current) return;
        startTransition(() => {
          if (!result.ok) fail();
          else if (!queued.current) setStatus({ state: "saved", source: source.current });
        });
      } catch {
        if (run === generation.current) startTransition(fail);
      } finally {
        inFlight.current = false;
        if (queued.current) {
          queued.current = false;
          flush();
        }
      }
    });
  }

  function update(change: Partial<Appearance>, from: AppearanceSource) {
    latest.current = { ...latest.current, ...change };
    source.current = from;
    setDraft((current) => ({ ...current, ...change }));
    setStatus({ state: "saving", source: from });
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, saveDelay);
  }

  const savedBackgroundUrl = backgroundVersion
    ? "/configuracoes/fundo?v=" + encodeURIComponent(backgroundVersion)
    : undefined;
  const backgroundUrl = backgroundPreview ?? savedBackgroundUrl;
  const style = {
    "--workspace-accent": preferences.accent_color,
    "--workspace-on-accent": textOnAccent(preferences.accent_color),
    "--workspace-accent-text": readableAccent(preferences.accent_color, preferences.theme),
    "--workspace-card-opacity": preferences.card_opacity + "%",
  } as CSSProperties;

  return (
    <main className={className} data-theme={preferences.theme} style={style}>
      {backgroundUrl && <div aria-hidden="true" className="workspace-background" style={{
        backgroundImage: `linear-gradient(var(--workspace-image-overlay), var(--workspace-image-overlay)), url("${backgroundUrl}")`,
      }} />}
      <AppearanceContext value={{ preferences, update, status, savedBackgroundUrl, setBackgroundPreview }}>
        {children}
      </AppearanceContext>
    </main>
  );
}
