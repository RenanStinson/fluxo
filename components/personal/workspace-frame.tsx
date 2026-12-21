import type { ReactNode } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import type { readAppearance } from "@/lib/personal/data";
import { AppearanceProvider } from "./appearance-provider";
import { BottomNavigation, WorkspaceHeader, type HeaderProfile } from "./workspace-navigation";

const frameClass = "workspace relative isolate min-h-dvh px-3 pt-3 pb-[calc(6rem+env(safe-area-inset-bottom))]"
  + " sm:px-6 sm:pt-6 md:px-8 md:pb-8";

/** Shared private frame: appearance, header, bottom menu. Kept mounted by the (espaco) layout. */
export function WorkspaceFrame({ appearance, profile, children }: {
  appearance: Awaited<ReturnType<typeof readAppearance>>;
  profile: HeaderProfile;
  children: ReactNode;
}) {
  const { backgroundVersion, theme, accent_color, card_opacity } = appearance;
  return (
    <AppearanceProvider appearance={{ theme, accent_color, card_opacity }} backgroundVersion={backgroundVersion ?? undefined}
      className={frameClass}>
      <div className="mx-auto max-w-7xl space-y-4 sm:space-y-6">
        <WorkspaceHeader profile={profile} />
        {children}
      </div>
      <BottomNavigation />
    </AppearanceProvider>
  );
}

/** Placeholder of the whole frame while the session and preferences load (dark is the default theme). */
export function WorkspaceFrameSkeleton() {
  return (
    <main className={frameClass} data-theme="dark" aria-busy="true">
      <div className="mx-auto max-w-7xl space-y-4 sm:space-y-6">
        <div className="space-y-4 sm:space-y-6">
          <div className="flex items-center justify-between">
            <Skeleton className="h-12 w-32 rounded-full" />
            <Skeleton className="hidden h-12 w-44 rounded-full md:block lg:w-[33rem]" />
            <div className="flex gap-2"><Skeleton className="size-12 rounded-full" /><Skeleton className="size-12 rounded-full" /></div>
          </div>
          <Skeleton className="h-9 w-52" />
        </div>
        <PageSkeleton />
      </div>
    </main>
  );
}

export function PageSkeleton({ label = "Carregando…" }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" className="space-y-4 sm:space-y-6">
      <span className="sr-only">{label}</span>
      <div className="space-y-4 rounded-xl border bg-card p-4 sm:p-6">
        <Skeleton className="h-6 w-40" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[0, 1, 2].map((item) => <Skeleton key={item} className="h-20" />)}
        </div>
      </div>
      <div className="space-y-3 rounded-xl border bg-card p-4 sm:p-6">
        {[0, 1, 2, 3].map((item) => <Skeleton key={item} className="h-12" />)}
      </div>
    </div>
  );
}
