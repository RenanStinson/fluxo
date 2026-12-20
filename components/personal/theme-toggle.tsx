"use client";

import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAppearance, type AppearanceSource } from "./appearance-provider";

export function AppearanceStatus({ source, quiet }: { source: AppearanceSource; quiet?: boolean }) {
  const { status } = useAppearance();
  const own = status.source === source;
  const text = !own ? "" : {
    idle: "",
    saving: quiet ? "" : "Salvando…",
    saved: quiet ? "" : "Preferências salvas.",
    error: "Não foi possível salvar a aparência. Os últimos valores salvos foram restaurados.",
  }[status.state];
  return (
    <p aria-live="polite" className={own && status.state === "error"
      ? "text-sm font-semibold text-destructive" : "text-sm text-muted-foreground"}>
      {text}
    </p>
  );
}

export function ThemeToggle() {
  const { preferences, update } = useAppearance();
  const dark = preferences.theme === "dark";
  const label = dark ? "Ativar tema claro" : "Ativar tema escuro";
  return (
    <Button type="button" variant="outline" size="icon" className="size-12 bg-card/90 shadow-sm backdrop-blur" aria-label={label} title={label}
      onClick={() => update({ theme: dark ? "light" : "dark" }, "header")}>
      {dark ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
    </Button>
  );
}
