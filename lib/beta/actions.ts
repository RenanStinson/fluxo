"use server";

import { revalidatePath } from "next/cache";
import { formInput, validateForm, type FormResult } from "@/lib/forms";
import { requireCurrentUser } from "@/lib/auth/session";
import { authorizedPilot } from "./data";
import { commentInput } from "./model";

export async function sendBetaComment(feature: string, form: FormData): Promise<FormResult> {
  const workspace = await requireCurrentUser();
  const pilot = await authorizedPilot(workspace, feature);
  const denied = { ok: false, message: "O teste está indisponível para esta conta. Volte às Configurações." };
  if (!pilot) return denied;
  const input = validateForm(commentInput, formInput(form));
  if (!input.success) return { ok: false, message: input.message, fieldErrors: input.fieldErrors };
  const { error } = await workspace.supabase.from("personal_beta_comments")
    .insert({ feature_id: pilot.id, body: input.data.body });
  if (error?.code === "42501" || error?.code === "23503") return denied;
  if (error) return { ok: false, message: "Não foi possível enviar. Confira a conexão e tente novamente." };
  revalidatePath("/configuracoes");
  return { ok: true, message: "Comentário enviado. Consulte o histórico em Configurações." };
}
