import { ViewTransition, type ReactNode } from "react";

/**
 * Content of a private page. The Suspense boundary comes from `app/(espaco)/loading.tsx`; when the content
 * replaces the loading skeleton it enters with a short reveal.
 */
export function PageReveal({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter="page-enter" default="none">
      <div className="space-y-4 sm:space-y-6">{children}</div>
    </ViewTransition>
  );
}
