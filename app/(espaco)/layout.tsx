import { Suspense } from "react";
import { WorkspaceFrame, WorkspaceFrameSkeleton } from "@/components/personal/workspace-frame";
import { PurchaseReviewProvider } from "@/components/personal/purchase-draft";
import { readAccountProfile } from "@/lib/auth/profile";
import { personalWorkspace, readAppearance } from "@/lib/personal/data";

async function PersonalFrame({ children }: LayoutProps<"/">) {
  const workspace = await personalWorkspace();
  const appearance = await readAppearance(workspace);
  const { name, photo, initials, email } = readAccountProfile(workspace.user);
  return <WorkspaceFrame appearance={appearance} profile={{ name, photo, initials, email }}>
    <PurchaseReviewProvider key={workspace.user.id}>{children}</PurchaseReviewProvider>
  </WorkspaceFrame>;
}

export default function PersonalLayout(props: LayoutProps<"/">) {
  return <Suspense fallback={<WorkspaceFrameSkeleton />}><PersonalFrame {...props} /></Suspense>;
}
