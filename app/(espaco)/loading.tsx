import { ViewTransition } from "react";
import { PageSkeleton } from "@/components/personal/workspace-frame";

export default function PersonalPageLoading() {
  return (
    <ViewTransition exit="page-exit" default="none">
      <PageSkeleton />
    </ViewTransition>
  );
}
