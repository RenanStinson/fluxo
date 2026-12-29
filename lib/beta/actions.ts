"use server";

import { revalidatePath } from "next/cache";
import { formInput, validateForm, type FormResult } from "@/lib/forms";
import { requireCurrentUser } from "@/lib/auth/session";
import { commentInput, releasedFeature } from "./model";

export async function sendBetaComment(feature: string, form: FormData): Promise<FormResult> {
  const workspace = await requireCurrentUser();
  const resource = releasedFeature(feature);
  const denied = { ok: false, message: "O envio de comentários está indisponível para este recurso." };
  if (!resource) return denied;
  const input = validateForm(commentInput, formInput(form));
  if (!input.success) return { ok: false, message: input.message, fieldErrors: input.fieldErrors };
  const { error } = await workspace.supabase.from("personal_beta_comments")
    .insert({ feature_id: resource.id, body: input.data.body });
  if (error?.code === "42501" || error?.code === "23503") return denied;
  if (error) return { ok: false, message: "Não foi possível enviar. Confira a conexão e tente novamente." };
  revalidatePath("/configuracoes");
  return { ok: true, message: "Comentário enviado. Consulte o histórico em Configurações." };
}
