import { ViewTransition, type ReactNode } from "react";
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
export function PageLoading({ label }: { label: string }) {
  return (
    <ViewTransition exit="page-exit" default="none">
      <PageSkeleton label={label} />
    </ViewTransition>
  );
}
