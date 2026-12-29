import "server-only";

import type { WorkspaceContext } from "@/lib/personal/data";
import { activePilot, pilotInput } from "./model";

export async function authorizedPilot({ supabase, user }: WorkspaceContext, feature: unknown) {
  const id = pilotInput.safeParse(feature);
  if (!id.success) return null;
  const { data, error } = await supabase.from("personal_beta_access").select("active")
    .eq("user_id", user.id).eq("feature_id", id.data).maybeSingle();
  if (error) return null;
  return activePilot(id.data, data?.active === true);
}

export async function readPilotSettings({ supabase, user }: WorkspaceContext) {
  const { data, error } = await supabase.from("personal_beta_access").select("feature_id, active")
    .eq("user_id", user.id).order("feature_id");
  if (error || !data.length) return null;
  const pilots = data.flatMap((row) => activePilot(row.feature_id, row.active === true) ?? []);
  const history = await supabase.from("personal_beta_comments").select("id, feature_id, body, created_at")
    .eq("user_id", user.id).order("created_at", { ascending: false }).order("id").limit(20);
  if (!pilots.length && !history.error && !history.data.length) return null;
  return { pilots, comments: history.data, historyError: Boolean(history.error) };
}
