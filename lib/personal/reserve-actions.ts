"use server";

import { revalidatePath } from "next/cache";
import { requireCurrentUser } from "@/lib/auth/session";
import { releasedFeature } from "@/lib/beta/model";
import { formInput, validateForm, type FormResult } from "@/lib/forms";
import { goalInput, goalReference, movementInput, movementReference } from "./reserves";

function failed(message: string): FormResult {
  return { ok: false, message };
}

function saved(message: string): FormResult {
  revalidatePath("/dashboard/reservas");
  return { ok: true, message };
}

function available(owner: string, currentUser: string) {
  return owner === currentUser && !!releasedFeature("FLX-13");
}

const outdated = "A conta ou a meta mudou. Atualize a página e tente novamente.";

export async function saveGoal(form: FormData): Promise<FormResult> {
  const { user, supabase } = await requireCurrentUser();
  const parsed = validateForm(goalInput, formInput(form));
  if (!parsed.success) return { ok: false, message: parsed.message, fieldErrors: parsed.fieldErrors };
  const { owner, id, mode, name, target } = parsed.data;
  if (!available(owner, user.id)) return failed(outdated);
  const table = supabase.from("personal_reserve_goals");
  const values = { name, target_cents: target };
  const write = mode === "create"
    ? table.insert({ ...values, user_id: user.id, id })
    : table.update(values).eq("user_id", user.id).eq("id", id);
  const { data, error } = await write.select("id").maybeSingle();
  if (error?.code === "23505") {
    const message = "Você já tem uma meta com esse nome. Escolha outro.";
    return { ok: false, message, fieldErrors: { name: [message] } };
  }
  if (error) return failed("Não foi possível salvar a meta. Confira os dados e tente novamente.");
  if (!data) return failed(outdated);
  return saved(mode === "create" ? "Meta criada." : "Meta atualizada.");
}

export async function removeGoal(form: FormData): Promise<FormResult> {
  const { user, supabase } = await requireCurrentUser();
  const parsed = goalReference.safeParse(formInput(form));
  if (!parsed.success || !available(parsed.data.owner, user.id)) return failed(outdated);
  const { data, error } = await supabase.from("personal_reserve_goals").delete()
    .eq("user_id", user.id).eq("id", parsed.data.goal).select("id").maybeSingle();
  if (error || !data) return failed("Atualize a página. Só é possível excluir uma meta sem movimentações.");
  return saved("Meta excluída.");
}

export async function recordMovement(form: FormData): Promise<FormResult> {
  const { user, supabase } = await requireCurrentUser();
  const parsed = validateForm(movementInput, formInput(form));
  if (!parsed.success) return { ok: false, message: parsed.message, fieldErrors: parsed.fieldErrors };
  const { owner, goal, id, kind, amount, month } = parsed.data;
  if (!available(owner, user.id)) return failed(outdated);
  const { error } = await supabase.from("personal_reserve_movements").insert({
    user_id: user.id, goal_id: goal, id, month: month + "-01",
    change_cents: kind === "deposit" ? amount : -amount,
  });
  if (error?.code === "23514") {
    const message = "A retirada deixaria a reserva negativa neste mês ou em um mês seguinte. Reduza o valor ou revise o histórico.";
    return { ok: false, message, fieldErrors: { amount: [message] } };
  }
  if (error?.code === "23505") return failed("Este envio já foi registrado. Atualize a página para conferir.");
  if (error?.code === "23503") return failed(outdated);
  if (error) return failed("Não foi possível registrar. Confira a conexão e tente novamente.");
  return saved(kind === "deposit" ? "Aporte registrado." : "Retirada registrada.");
}

export async function removeMovement(form: FormData): Promise<FormResult> {
  const { user, supabase } = await requireCurrentUser();
  const parsed = movementReference.safeParse(formInput(form));
  if (!parsed.success || !available(parsed.data.owner, user.id)) return failed(outdated);
  const { data, error } = await supabase.from("personal_reserve_movements").delete()
    .eq("user_id", user.id).eq("goal_id", parsed.data.goal).eq("id", parsed.data.id).select("id").maybeSingle();
  if (error?.code === "23514") return failed("Esse aporte cobre retiradas. Corrija as retiradas primeiro.");
  if (error || !data) return failed("Registro indisponível. Atualize a página e confira o histórico.");
  return saved("Registro removido.");
}
