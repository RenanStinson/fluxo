import "server-only";

import type { WorkspaceContext } from "@/lib/personal/data";
export async function readCommentHistory({ supabase, user }: WorkspaceContext) {
  const { data, error } = await supabase.from("personal_beta_comments").select("id, feature_id, body, created_at")
    .eq("user_id", user.id).order("created_at", { ascending: false }).order("id").limit(20);
  return { comments: data ?? [], historyError: Boolean(error) };
}
