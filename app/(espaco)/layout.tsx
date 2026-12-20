import { Suspense } from "react";
import { WorkspaceFrame, WorkspaceFrameSkeleton } from "@/components/personal/workspace-frame";
import { personalWorkspace, readAppearance } from "@/lib/personal/data";

async function PersonalFrame({ children }: LayoutProps<"/">) {
  const workspace = await personalWorkspace();
  const appearance = await readAppearance(workspace);
  return <WorkspaceFrame appearance={appearance} email={workspace.user.email}>{children}</WorkspaceFrame>;
}

export default function PersonalLayout(props: LayoutProps<"/">) {
  return <Suspense fallback={<WorkspaceFrameSkeleton />}><PersonalFrame {...props} /></Suspense>;
}
