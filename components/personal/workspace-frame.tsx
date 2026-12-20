import type { ReactNode } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import type { readAppearance } from "@/lib/personal/data";
import { AppearanceProvider } from "./appearance-provider";
import { AppearanceStatus, ThemeToggle } from "./theme-toggle";

export function WorkspaceFrame({ appearance, email, section = "dashboard", month, children }: {
  appearance: Awaited<ReturnType<typeof readAppearance>>;
  email?: string;
  section?: "dashboard" | "statement" | "settings";
  month?: string;
  children: ReactNode;
}) {
  const period = month ? `?mes=${month}` : "";
  const navigation = [
    { section: "dashboard", href: "/dashboard" + period, label: "Dashboard" },
    { section: "statement", href: "/extrato" + period, label: "Extrato" },
    { section: "settings", href: "/configuracoes", label: "Configurações" },
  ];
  const title = { dashboard: "Seu espaço pessoal", statement: "Extrato", settings: "Configurações" }[section];
  const { backgroundVersion, theme, accent_color, card_opacity } = appearance;

  return (
    <AppearanceProvider appearance={{ theme, accent_color, card_opacity }} backgroundVersion={backgroundVersion ?? undefined}
      className="workspace relative isolate min-h-screen px-4 py-6 sm:px-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="rounded-xl border bg-background px-5 py-4 sm:flex sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-sm font-semibold tracking-widest text-highlight">FLUXO</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
              {title}
            </h1>
            {email && <p className="mt-1 break-all text-sm text-muted-foreground">{email}</p>}
          </div>
          <div className="mt-3 space-y-1 sm:mt-0 sm:text-right">
            <div className="flex flex-wrap items-center gap-2 sm:justify-end">
              <nav aria-label="Espaço pessoal" className="flex flex-wrap gap-2">
                {navigation.map((item) => <Button key={item.section} asChild size="sm"
                  variant={section === item.section ? "default" : "outline"}>
                  <Link href={item.href} prefetch={false} aria-current={section === item.section ? "page" : undefined}>
                    {item.label}
                  </Link>
                </Button>)}
              </nav>
              <ThemeToggle />
            </div>
            <AppearanceStatus source="header" quiet />
          </div>
        </header>
        {children}
      </div>
    </AppearanceProvider>
  );
}
