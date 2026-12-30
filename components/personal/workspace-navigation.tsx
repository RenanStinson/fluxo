"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { House, Plus, ReceiptText, Settings, UserRound, type LucideIcon } from "lucide-react";
import { FlowMark } from "./flow-mark";
import { FeatureBadge } from "@/components/feature-badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import type { FeatureId } from "@/lib/feature-releases";
import { financialMonthPattern } from "@/lib/personal/period";
import { AppearanceStatus, ThemeToggle } from "./theme-toggle";

type Destination = { path: string; label: string; title: string; icon: LucideIcon; primary?: boolean; feature?: FeatureId };

export const destinations: Destination[] = [
  { path: "/dashboard", label: "Início", title: "Visão geral", icon: House },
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

export type HeaderProfile = { name?: string; photo?: string; initials?: string; email?: string };

function ProfileLink({ profile, href }: { profile: HeaderProfile; href: string }) {
  const name = profile.name ?? profile.email ?? "sua conta";
  return <Link href={href} aria-label={`Perfil de ${name}`} title={name}
    className="rounded-full outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
    <Avatar className="size-10 border border-border">
      {profile.photo && <AvatarImage src={profile.photo} alt="" referrerPolicy="no-referrer" />}
      <AvatarFallback className="text-sm font-semibold">{profile.initials || <UserRound aria-hidden="true" className="size-5" />}</AvatarFallback>
    </Avatar>
  </Link>;
}

export function WorkspaceHeader({ profile }: { profile: HeaderProfile }) {
  const { current, href } = useNavigationContext();
  const create = destinations.find(item => item.primary)!;
  return (
    <header className="workspace-header">
      <div className="workspace-bar">
        <Link href={href("/dashboard")} className="fluxo-brand" aria-label="Fluxo, voltar ao início">
          <FlowMark />Fluxo
        </Link>
        <nav aria-label="Espaço pessoal" className="hidden md:block">
          <ul className="workspace-links">
            {destinations.filter(item => !item.primary).map(({ path, label, icon: Icon, feature }) => {
              const active = current?.path === path;
              return <li key={path}>
                <Button asChild size="sm" variant="ghost" className="h-11 px-4">
                  <Link href={href(path)} aria-current={active ? "page" : undefined} title={label} className="relative">
                    <Icon aria-hidden="true" /><span className="sr-only min-[950px]:not-sr-only">{label}</span>
                    <FeatureBadge feature={feature} />
                    <PendingHint className="nav-pending absolute inset-x-3 bottom-0.5 lg:inset-x-4 h-0.5 rounded-full" />
                  </Link>
                </Button>
              </li>;
            })}
          </ul>
        </nav>
        <div className="flex items-center gap-2 sm:gap-3 md:ml-auto">
          <Button asChild className="create-entry relative hidden h-11 md:inline-flex">
            <Link href={href(create.path)} aria-current={current?.primary ? "page" : undefined}>
              <Plus aria-hidden="true" />{create.label}
              <PendingHint className="nav-pending absolute inset-x-5 bottom-1 h-0.5 rounded-full" />
            </Link>
          </Button>
          <ThemeToggle />
          <ProfileLink profile={profile} href={href("/configuracoes") + "#perfil"} />
        </div>
      </div>
      {/* The dashboard shows its title inside its own content column, beside the section rail. */}
      {current?.path === "/dashboard" ? <AppearanceStatus source="header" quiet />
        : <div className="workspace-title flex flex-wrap items-end justify-between gap-x-4 gap-y-1 pt-6">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-[2rem]">
            {current?.title ?? "Visão geral"} <FeatureBadge feature={current?.feature} />
          </h1>
          <AppearanceStatus source="header" quiet />
        </div>}
    </header>
  );
}

export function BottomNavigation() {
  const { current, href } = useNavigationContext();
  return (
    <nav aria-label="Menu principal" className="workspace-bottom-nav fixed inset-x-0 bottom-0 z-40 border-t bg-background/95
      pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      <ul className="mx-auto grid max-w-md grid-cols-4">
        {destinations.map(({ path, label, icon: Icon, primary, feature }) => {
          const active = current?.path === path;
          return <li key={path} className="flex justify-center">
            <Link href={href(path)} aria-current={active ? "page" : undefined} aria-label={label}
              className={`relative flex min-h-16 min-w-0 w-full flex-col items-center justify-center gap-1 px-1 text-xs font-medium
                outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 ${active ? "text-foreground" : "text-muted-foreground"}`}>
              {primary
                ? <span className="mobile-create grid size-9 place-items-center rounded-full bg-primary text-primary-foreground">
                  <Icon aria-hidden="true" className="size-6" />
                </span>
                : <Icon aria-hidden="true" className="size-5" />}
              <span className="leading-tight">{primary ? "Novo" : path === "/configuracoes" ? "Ajustes" : label}</span>
              <FeatureBadge feature={feature} />
              {active && <span aria-hidden="true" className="absolute top-0 h-0.5 w-8 rounded-full bg-primary" />}
              <PendingHint className="nav-pending absolute bottom-1 h-0.5 w-6 rounded-full" />
            </Link>
          </li>;
        })}
      </ul>
    </nav>
  );
}
