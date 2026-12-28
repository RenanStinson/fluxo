"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { House, Plus, ReceiptText, Settings, UserRound, type LucideIcon } from "lucide-react";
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

function BrandMark() {
  return <span aria-hidden="true" className="flex size-8 shrink-0 flex-col justify-center gap-[3px] rounded-lg bg-primary px-[7px]">
    <span className="h-[3px] w-full -skew-y-12 rounded-full bg-primary-foreground" />
    <span className="h-[3px] w-2/3 -skew-y-12 rounded-full bg-primary-foreground" />
  </span>;
}

function ProfileLink({ profile, href }: { profile: HeaderProfile; href: string }) {
  const name = profile.name ?? profile.email ?? "sua conta";
  return <Link href={href} aria-label={`Perfil de ${name}`} title={name}
    className="rounded-full outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
    <Avatar className="size-12 border-2 border-card shadow-sm">
      {profile.photo && <AvatarImage src={profile.photo} alt="" referrerPolicy="no-referrer" />}
      <AvatarFallback className="text-sm font-semibold">{profile.initials || <UserRound aria-hidden="true" className="size-5" />}</AvatarFallback>
    </Avatar>
  </Link>;
}

export function WorkspaceHeader({ profile }: { profile: HeaderProfile }) {
  const { current, href } = useNavigationContext();
  const surface = "bg-card/90 shadow-sm backdrop-blur";
  return (
    <header className="workspace-header space-y-5 sm:space-y-7">
      <div className="flex items-center justify-between gap-3 md:grid md:grid-cols-[1fr_auto_1fr]">
        <Link href={href("/dashboard")} className={`${surface} flex h-12 w-fit items-center gap-2.5 rounded-full pr-5 pl-2
          text-lg font-semibold tracking-tight outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50`}>
          <BrandMark />Fluxo
        </Link>
        {/* Between md and lg the four labels do not fit beside the brand and the account buttons: icons only there. */}
        <nav aria-label="Espaço pessoal" className="hidden md:block">
          <ul className={`${surface} flex items-center gap-1 rounded-full p-1.5`}>
            {destinations.map(({ path, label, icon: Icon, primary, feature }) => {
              const active = current?.path === path;
              return <li key={path}>
                <Button asChild size="sm" variant={active ? "default" : "ghost"}
                  className={`h-9 px-3 lg:px-4 ${active ? "" : "text-muted-foreground hover:text-foreground"} ${primary && !active ? "text-highlight" : ""}`}>
                  <Link href={href(path)} aria-current={active ? "page" : undefined} title={label} className="relative">
                    <Icon aria-hidden="true" /><span className="sr-only lg:not-sr-only">{label}</span>
                    <FeatureBadge feature={feature} />
                    <PendingHint className="nav-pending absolute inset-x-3 bottom-0.5 lg:inset-x-4 h-0.5 rounded-full" />
                  </Link>
                </Button>
              </li>;
            })}
          </ul>
        </nav>
        <div className="flex items-center gap-2 md:justify-self-end">
          <ThemeToggle />
          <ProfileLink profile={profile} href={href("/configuracoes") + "#perfil"} />
        </div>
      </div>
      {/* The dashboard shows its title inside its own content column, beside the section rail. */}
      {current?.path === "/dashboard" ? <AppearanceStatus source="header" quiet />
        : <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1 px-1">
          <h1 className="text-3xl font-medium tracking-tight sm:text-4xl">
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
            <Link href={href(path)} aria-current={active ? "page" : undefined}
              className={`relative flex min-h-16 w-full flex-col items-center justify-center gap-1 px-1 text-[11px] font-medium
                outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 ${active ? "text-foreground" : "text-muted-foreground"}`}>
              {primary
                ? <span className="-mt-6 grid size-14 place-items-center rounded-full bg-primary text-primary-foreground shadow-lg ring-4 ring-background">
                  <Icon aria-hidden="true" className="size-6" />
                </span>
                : <Icon aria-hidden="true" className="size-5" />}
              <span className="leading-tight">{label}</span>
              <FeatureBadge feature={feature} />
              {active && !primary && <span aria-hidden="true" className="absolute top-0 h-0.5 w-8 rounded-full bg-primary" />}
              <PendingHint className="nav-pending absolute bottom-1 h-0.5 w-6 rounded-full" />
            </Link>
          </li>;
        })}
      </ul>
    </nav>
  );
}
