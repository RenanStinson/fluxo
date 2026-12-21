import { ViewTransition, type ReactNode } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { PageSkeleton } from "./workspace-frame";

/**
 * Content of a private page. Its Suspense boundary comes from the route's own `loading.tsx`, keyed by the page
 * segment and its search params, so a month change also shows the loading state; the content then enters with a
 * short reveal.
 */
export function PageReveal({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter="page-enter" default="none">
      <div className="space-y-4 sm:space-y-6">{children}</div>
    </ViewTransition>
  );
}

/** Body of each private `loading.tsx`: a skeleton that leaves with a short fade when the content arrives. */
export function PageLoading({ label, layout }: { label: string; layout?: "dashboard" }) {
  return (
    <ViewTransition exit="page-exit" default="none">
      {layout === "dashboard" ? <DashboardSkeleton label={label} /> : <PageSkeleton label={label} />}
    </ViewTransition>
  );
}

function DashboardSkeleton({ label }: { label: string }) {
  const card = "rounded-3xl border bg-card p-5";
  return (
    <div role="status" aria-live="polite" className="xl:grid xl:grid-cols-[3rem_minmax(0,1fr)] xl:gap-6">
      <span className="sr-only">{label}</span>
      <div className="hidden flex-col items-center gap-3 xl:flex">
        {[0, 1, 2, 3, 4].map((item) => <Skeleton key={item} className="size-12 rounded-full" />)}
      </div>
      <div className="space-y-4 sm:space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 px-1">
          <div className="space-y-2"><Skeleton className="h-6 w-44" /><Skeleton className="h-4 w-32" /></div>
          <div className="flex gap-2"><Skeleton className="h-12 w-72 rounded-full" /><Skeleton className="h-12 w-36 rounded-full" /></div>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((item) => <div key={item} className={`${card} space-y-3`}>
            <Skeleton className="h-4 w-24" /><Skeleton className="h-8 w-40" /><Skeleton className="h-4 w-44" />
          </div>)}
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
          <div className={`${card} space-y-4`}><Skeleton className="h-5 w-48" /><Skeleton className="h-64" /></div>
          <div className={`${card} space-y-4`}><Skeleton className="h-5 w-48" /><Skeleton className="mx-auto size-56 rounded-full" /></div>
        </div>
      </div>
    </div>
  );
}
