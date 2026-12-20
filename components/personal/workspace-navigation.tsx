"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { House, Plus, ReceiptText, Settings, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { financialMonthPattern } from "@/lib/personal/period";
import { AppearanceStatus, ThemeToggle } from "./theme-toggle";

type Destination = { path: string; label: string; title: string; icon: LucideIcon; primary?: boolean };

export const destinations: Destination[] = [
  { path: "/dashboard", label: "Início", title: "Seu espaço pessoal", icon: House },
  { path: "/extrato", label: "Extrato", title: "Extrato", icon: ReceiptText },
  { path: "/lancamentos/novo", label: "Novo lançamento", title: "Novo lançamento", icon: Plus, primary: true },
  { path: "/configuracoes", label: "Configurações", title: "Configurações", icon: Settings },
];

/** Current destination and the month in consultation, carried to every menu link. */
function useNavigationContext() {
  const pathname = usePathname();
  const month = useSearchParams().get("mes");
  const query = month && financialMonthPattern.test(month) ? `?mes=${month}` : "";
  const current = destinations.find(({ path }) => pathname === path || pathname.startsWith(path + "/"));
  return { current, href: (path: string) => path + query };
}

function PendingHint({ className }: { className: string }) {
  const { pending } = useLinkStatus();
  return <span aria-hidden="true" data-pending={pending} className={className} />;
}

export function WorkspaceHeader({ email }: { email?: string }) {
  const { current, href } = useNavigationContext();
  return (
    <header className="workspace-header rounded-xl border bg-background px-4 py-3 sm:px-5 sm:py-4 md:flex md:items-center md:justify-between md:gap-4">
      <div className="flex min-w-0 items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold tracking-widest text-highlight sm:text-sm">FLUXO</p>
          <h1 className="mt-0.5 truncate text-xl font-semibold tracking-tight sm:text-2xl md:text-3xl">
            {current?.title ?? "Seu espaço pessoal"}
          </h1>
          {email && <p className="mt-1 hidden break-all text-sm text-muted-foreground md:block">{email}</p>}
        </div>
        <div className="md:hidden"><ThemeToggle /></div>
      </div>
      <div className="hidden space-y-1 md:block md:text-right">
        <div className="flex flex-wrap items-center justify-end gap-2">
          <nav aria-label="Espaço pessoal" className="flex flex-wrap items-center gap-2">
            {destinations.map(({ path, label, icon: Icon, primary }) => {
              const active = current?.path === path;
              return <Button key={path} asChild size="sm" variant={primary || active ? "default" : "outline"}
                className={primary ? "shadow-sm" : undefined}>
                <Link href={href(path)} aria-current={active ? "page" : undefined} className="relative">
                  <Icon aria-hidden="true" />{label}
                  <PendingHint className="nav-pending absolute inset-x-2 -bottom-1 h-0.5 rounded-full" />
                </Link>
              </Button>;
            })}
          </nav>
          <ThemeToggle />
        </div>
        <AppearanceStatus source="header" quiet />
      </div>
      <div className="md:hidden"><AppearanceStatus source="header" quiet /></div>
    </header>
  );
}

export function BottomNavigation() {
  const { current, href } = useNavigationContext();
  return (
    <nav aria-label="Menu principal" className="workspace-bottom-nav fixed inset-x-0 bottom-0 z-40 border-t bg-background/95
      pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      <ul className="mx-auto grid max-w-md grid-cols-4">
        {destinations.map(({ path, label, icon: Icon, primary }) => {
          const active = current?.path === path;
          return <li key={path} className="flex justify-center">
            <Link href={href(path)} aria-current={active ? "page" : undefined}
              className={`relative flex min-h-16 w-full flex-col items-center justify-center gap-1 px-1 text-[11px] font-medium
                outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 ${active ? "text-foreground" : "text-muted-foreground"}`}>
              {primary
                ? <span className="-mt-6 grid size-14 place-items-center rounded-full bg-primary text-primary-foreground shadow-lg ring-4 ring-background">
                  <Icon aria-hidden="true" className="size-6" />
                </span>
                : <Icon aria-hidden="true" className="size-5" />}
              <span className="leading-tight">{label}</span>
              {active && !primary && <span aria-hidden="true" className="absolute top-0 h-0.5 w-8 rounded-full bg-primary" />}
              <PendingHint className="nav-pending absolute bottom-1 h-0.5 w-6 rounded-full" />
            </Link>
          </li>;
        })}
      </ul>
    </nav>
  );
}
