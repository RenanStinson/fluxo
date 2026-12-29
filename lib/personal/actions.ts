"use server";

import { suggestClassification, ruleInput, ruleReference, ruleState } from "./classification";
import { revalidatePath } from "next/cache";
import { releasedFeature } from "@/lib/beta/model";
import { requireCurrentUser } from "@/lib/auth/session";
import { formInput, validateForm, type FieldErrors, type FormResult } from "@/lib/forms";
import { backgroundBucket, readPreparedRules } from "./data";
import {
  appearanceInput, categoryInput, confirmationInput, entryInput, entryTypeInput, financialMonthInput, identifier, seriesDetailsInput,
  seriesScopeInput, templateInput, templateReference,
} from "./model";

type Result = FormResult;

function fail(message: string, fieldErrors?: FieldErrors): Result { return { ok: false, message, fieldErrors }; }

function saved(message: string): Result {
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/projecao");
  revalidatePath("/dashboard/compromissos");
  revalidatePath("/dashboard/fechamento");
  revalidatePath("/extrato");
  revalidatePath("/extrato/importar");
  revalidatePath("/configuracoes");
  revalidatePath("/lancamentos/novo");
  return { ok: true, message };
}

export async function saveClassificationRule(form: FormData): Promise<Result> {
  const { user, supabase } = await requireCurrentUser();
  const parsed = validateForm(ruleInput, formInput(form));
  if (!parsed.success) return fail(parsed.message, parsed.fieldErrors);
  const { owner, id, ...values } = parsed.data;
  if (owner !== user.id || !releasedFeature("FLX-10")) return fail("Atualize a página e confira a conta atual.");
  const table = supabase.from("personal_classification_rules");
  const write = id ? table.update(values).eq("user_id", user.id).eq("id", id)
    : table.insert({ ...values, user_id: user.id });
  const { data, error } = await write.select("id").maybeSingle();
  if (error?.code === "23505") {
    const message = "Esta prioridade já está em uso. Escolha outro número.";
    return fail(message, { priority: [message] });
  }
  if (error?.code === "23503") return fail("Escolha uma categoria e um tipo ativos e compatíveis com a natureza.");
  if (error || !data) return fail("Não foi possível salvar a regra. Atualize a página e tente de novo.");
  return saved(id ? "Regra atualizada." : "Regra criada.");
}

export async function setRuleStatus(form: FormData): Promise<Result> {
  const { user, supabase } = await requireCurrentUser();
  const parsed = ruleState.safeParse(formInput(form));
  if (!releasedFeature("FLX-10") || !parsed.success || parsed.data.owner !== user.id) return fail("Atualize a página e confira a conta atual.");
  const active = parsed.data.active === "true";
  const { data, error } = await supabase.from("personal_classification_rules").update({ active })
    .eq("user_id", user.id).eq("id", parsed.data.id).select("id").maybeSingle();
  if (error || !data) return fail("Não foi possível alterar a regra. Atualize a página.");
  return saved(active ? "Regra reativada." : "Regra pausada.");
}

export async function deleteClassificationRule(form: FormData): Promise<Result> {
  const { user, supabase } = await requireCurrentUser();
  const parsed = ruleReference.safeParse(formInput(form));
  if (!releasedFeature("FLX-10") || !parsed.success || parsed.data.owner !== user.id) return fail("Atualize a página e confira a conta atual.");
  const { data, error } = await supabase.from("personal_classification_rules").delete()
    .eq("user_id", user.id).eq("id", parsed.data.id).select("id").maybeSingle();
  if (error || !data) return fail("Não foi possível excluir a regra. Atualize a página.");
  return saved("Regra excluída. Seus lançamentos foram preservados.");
}

export async function setConfirmation(input: unknown): Promise<Result> {
  const { user, supabase } = await requireCurrentUser();
  const parsed = confirmationInput.safeParse(input);
  if (!releasedFeature("FLX-06") || !parsed.success || parsed.data.owner !== user.id) {
    return fail("Atualize o Extrato e confira a conta e o mês selecionados.");
  }
  const { entry, month, confirmed } = parsed.data;
  const key = { user_id: user.id, entry_id: entry, applies_on: month + "-01" };
  const table = supabase.from("personal_confirmations");
  const { error } = confirmed ? await table.insert(key) : await table.delete().match(key);
  if (error && !(confirmed && error.code === "23505")) {
    return fail(error.code === "23514" || error.code === "23503"
      ? "Lançamento indisponível. Atualize o Extrato."
      : "Não foi possível salvar a conferência. Tente novamente.");
  }
  return saved(confirmed ? "Movimentação confirmada." : "Confirmação desfeita.");
}

export async function saveEntryTemplate(form: FormData): Promise<Result> {
  const { user, supabase } = await requireCurrentUser();
  const input = formInput(form);
  const reference = templateReference.safeParse(input);
  if (!releasedFeature("FLX-08") || !reference.success || reference.data.owner !== user.id) {
    return fail("Atualize a página e confira a conta antes de salvar o modelo.");
  }
  const result = validateForm(templateInput, input);
  if (!result.success) return fail(result.message, result.fieldErrors);
  const { error } = await supabase.from("personal_entry_templates")
    .insert({ ...result.data, user_id: user.id, id: reference.data.id });
  if (error?.code === "23503") return fail("Confira se o tipo e a categoria continuam ativos e compatíveis.");
  if (error && error.code !== "23505") return fail("Não foi possível salvar o modelo. Tente novamente.");
  revalidatePath("/lancamentos/novo");
  return { ok: true, message: "Modelo salvo. O saldo continua igual." };
}

export async function deleteEntryTemplate(form: FormData): Promise<Result> {
  const { user, supabase } = await requireCurrentUser();
  const reference = templateReference.safeParse(formInput(form));
  if (!releasedFeature("FLX-08") || !reference.success || reference.data.owner !== user.id) {
    return fail("Atualize a página e confira a conta antes de excluir o modelo.");
  }
  const { data, error } = await supabase.from("personal_entry_templates").delete()
    .eq("user_id", user.id).eq("id", reference.data.id).select("id").maybeSingle();
  if (error || !data) return fail("Modelo indisponível. Atualize a página e tente novamente.");
  revalidatePath("/lancamentos/novo");
  return { ok: true, message: "Modelo excluído. Os lançamentos anteriores foram preservados." };
}

export async function saveEntry(form: FormData) {
  const { supabase, user } = await requireCurrentUser();
  const owner = form.get("review_owner");
  if (owner !== null) {
    if (owner !== user.id) return fail("A sessão mudou. Refaça a simulação na conta atual.");
    if (!releasedFeature("FLX-04")) return fail("A simulação de compra está indisponível.");
  }
  if (form.has("template_id")) {
    const reference = templateReference.safeParse({ owner: form.get("template_owner"), id: form.get("template_id") });
    if (!releasedFeature("FLX-08") || !reference.success || reference.data.owner !== user.id || form.has("id") || owner !== null) {
      return fail("Atualize a página e escolha um modelo da conta atual.");
    }
    const { data, error } = await supabase.from("personal_entry_templates").select("id")
      .eq("user_id", user.id).eq("id", reference.data.id).maybeSingle();
    if (error || !data) return fail("Modelo indisponível. Atualize a página e escolha outro modelo.");
  }
  const result = validateForm(entryInput, formInput(form));
  if (!result.success) return fail(result.message, result.fieldErrors);
  const id = form.get("id");
  if (id === null) {
    if (form.has("rule_id")) {
      const reference = ruleReference.safeParse({ id: form.get("rule_id"), owner: form.get("rule_owner") });
      if (!releasedFeature("FLX-10") || !reference.success || reference.data.owner !== user.id || owner !== null) {
        return fail("Atualize a página e confira a conta e a regra.");
      }
      const { description, direction, category_id, entry_type_id } = result.data;
      const winner = suggestClassification(await readPreparedRules({ user, supabase }), description, direction);
      if (winner?.id !== reference.data.id ||
          (form.has("suggested_type") && winner.entry_type_id !== entry_type_id) ||
          (form.has("suggested_category") && winner.category_id !== category_id)) {
        return fail("A regra mudou. Atualize a página e confira a classificação.");
      }
    }
    const submission = identifier.safeParse(form.get("submission_id"));
    if (!submission.success) return fail("Não foi possível identificar este envio. Tente novamente.");
    const { error } = await supabase.from("personal_entries")
      .upsert({ ...result.data, id: submission.data, user_id: user.id }, {
        onConflict: "user_id,id",
        ignoreDuplicates: true,
      });
    if (error?.code === "23503") return fail("O tipo ou a categoria selecionados não estão disponíveis para este lançamento.");
    return error ? fail("Não foi possível adicionar. Confira a categoria e o tipo.") : saved("Lançamento adicionado.");
  }
  if (!identifier.safeParse(id).success) return fail("Lançamento inválido.");
  const { data, error } = await supabase.from("personal_entries").update(result.data)
    .eq("user_id", user.id).eq("id", id).eq("schedule", "once").select("id").maybeSingle();
  if (error?.code === "23503") return fail("O tipo ou a categoria selecionados não estão disponíveis para este lançamento.");
  return error || !data ? fail("Não foi possível atualizar este lançamento.") : saved("Lançamento atualizado.");
}

export async function changeSeries(form: FormData) {
  const { supabase } = await requireCurrentUser();
  const id = identifier.safeParse(form.get("id"));
  const month = financialMonthInput.safeParse(form.get("month"));
  const scope = seriesScopeInput.safeParse(form.get("scope"));
  const operation = form.get("operation");
  if (!id.success || !month.success || !scope.success ||
    (operation !== "edit" && operation !== "delete" && operation !== "end")) {
    return fail("Selecione uma ocorrência e um alcance válidos.");
  }
  const args = { p_id: id.data, p_month: month.data + "-01", p_operation: operation, p_scope: scope.data };
  if (operation === "edit") {
    const values = validateForm(seriesDetailsInput, formInput(form));
    if (!values.success) return fail(values.message, values.fieldErrors);
    Object.assign(args, {
      p_description: values.data.description,
      p_amount_cents: values.data.amount,
      p_category_id: values.data.category_id,
      p_entry_type_id: values.data.entry_type_id,
      p_installment_count: values.data.installment_count ?? null,
    });
  }
  const { data, error } = await supabase.rpc("change_personal_series", args);
  if (error?.code === "23503") return fail("Confira se a categoria e o tipo continuam disponíveis.");
  if (error?.code === "23514") return fail("Confira o valor e a quantidade de parcelas para o calendário da série.");
  if (error || !data) return fail("A alteração não pôde ser aplicada. Atualize o Extrato e confira a ocorrência selecionada.");
  return saved({ edit: "Alterações salvas.", delete: "Exclusão concluída.", end: "Recorrência encerrada." }[operation]);
}

function classificationTable(value: FormDataEntryValue | null) {
  if (value === "category") return "personal_categories";
  if (value === "type") return "personal_entry_types";
}

export async function saveEntryType(form: FormData) {
  const { supabase, user } = await requireCurrentUser();
  const result = validateForm(entryTypeInput, formInput(form));
  if (!result.success) return fail(result.message, result.fieldErrors);
  const row = result.data;
  const duplicate = "Já existe um tipo com esse nome para a natureza selecionada.";
  const id = form.get("id");
  if (id === null) {
    const { error } = await supabase.from("personal_entry_types").insert({ ...row, user_id: user.id });
    if (error?.code === "23505") return fail(duplicate);
    return error ? fail("Não foi possível cadastrar este tipo.") : saved("Tipo cadastrado.");
  }
  const item = identifier.safeParse(id);
  if (!item.success) return fail("Item inválido.");
  const { data, error } = await supabase.from("personal_entry_types").update(row)
    .eq("user_id", user.id).eq("id", item.data).select("id").maybeSingle();
  if (error?.code === "23505") return fail(duplicate);
  if (error?.code === "23503") {
    return fail("A natureza de um tipo em uso é preservada no histórico. Cadastre outro tipo na natureza desejada.");
  }
  return error || !data ? fail("Não foi possível atualizar este tipo.") : saved("Tipo atualizado.");
}

async function setClassificationStatus(form: FormData, table: "personal_categories" | "personal_entry_types") {
  const { supabase, user } = await requireCurrentUser();
  const id = identifier.safeParse(form.get("id"));
  const status = form.get("active");
  if (!id.success || (status !== "true" && status !== "false")) return fail("Selecione um item e um estado válidos.");
  const active = status === "true";
  const { data, error } = await supabase.from(table).update({ active })
    .eq("user_id", user.id).eq("id", id.data).select("id").maybeSingle();
  if (error || !data) return fail("Não foi possível alterar o estado deste item.");
  return saved(table === "personal_entry_types"
    ? (active ? "Tipo ativado." : "Tipo desativado.")
    : (active ? "Categoria ativada." : "Categoria desativada."));
}

export async function setEntryTypeStatus(form: FormData) {
  return setClassificationStatus(form, "personal_entry_types");
}

export async function setCategoryStatus(form: FormData) {
  return setClassificationStatus(form, "personal_categories");
}

export async function saveCategory(form: FormData) {
  const { supabase, user } = await requireCurrentUser();
  const result = validateForm(categoryInput, formInput(form));
  if (!result.success) return fail(result.message, result.fieldErrors);
  const duplicate = "Já existe uma categoria com esse nome para uma das naturezas selecionadas.";
  const id = form.get("id");
  if (id === null) {
    const { error } = await supabase.from("personal_categories").insert({ ...result.data, user_id: user.id });
    if (error?.code === "23505") return fail(duplicate);
    return error ? fail("Não foi possível cadastrar a categoria.") : saved("Categoria cadastrada.");
  }
  const category = identifier.safeParse(id);
  if (!category.success) return fail("Categoria inválida.");
  const { data, error } = await supabase.from("personal_categories").update(result.data)
    .eq("user_id", user.id).eq("id", category.data).select("id").maybeSingle();
  if (error?.code === "23505") return fail(duplicate);
  if (error?.code === "23503") return fail("A utilização escolhida é incompatível com movimentações já vinculadas a esta categoria.");
  return error || !data ? fail("Não foi possível atualizar a categoria.") : saved("Categoria atualizada.");
}

export async function replaceCategory(form: FormData) {
  const { supabase } = await requireCurrentUser();
  const source = identifier.safeParse(form.get("id"));
  const target = identifier.safeParse(form.get("replacement"));
  if (!source.success || !target.success || source.data === target.data) return fail("Escolha outra categoria para a substituição.");
  const { data, error } = await supabase.rpc("replace_personal_category", { p_source: source.data, p_target: target.data });
  if (error?.code === "23503") return fail("Escolha uma categoria que aceite a natureza de todas as movimentações vinculadas.");
  return error || !data ? fail("Não foi possível substituir. Confira se a categoria de destino ainda está ativa.")
    : saved("Vínculos transferidos e categoria excluída.");
}

export async function deletePersonalItem(form: FormData) {
  const { supabase, user } = await requireCurrentUser();
  const kind = form.get("kind");
  const table = kind === "entry" ? "personal_entries" : classificationTable(kind);
  const id = identifier.safeParse(form.get("id"));
  if (!table || !id.success) return fail("Item inválido.");
  const query = supabase.from(table).delete().eq("user_id", user.id).eq("id", id.data);
  const { data, error } = await (kind === "entry" ? query.eq("schedule", "once") : query).select("id").maybeSingle();
  if (error?.code === "23503") return fail(kind === "type"
    ? "Este tipo está em uso. Desative-o para retirá-lo dos novos lançamentos e preservar o histórico."
    : "Esta categoria está em uso. Desative-a ou substitua seus vínculos antes de excluí-la.");
  return error || !data ? fail("Não foi possível excluir este item.") : saved("Item excluído.");
}

export async function saveAppearance(form: FormData) {
  const { supabase, user } = await requireCurrentUser();
  const values = validateForm(appearanceInput, formInput(form));
  if (!values.success) return fail(values.message, values.fieldErrors);
  const { data, error } = await supabase.from("personal_workspaces").update(values.data)
    .eq("user_id", user.id).select("user_id").maybeSingle();
  return error || !data ? fail("Não foi possível salvar a aparência.") : saved("Aparência salva.");
}

export async function uploadBackground(form: FormData) {
  const { supabase, user } = await requireCurrentUser();
  const image = form.get("image");
  if (!(image instanceof File) || !image.size || image.size > 2 * 1024 * 1024 ||
    !["image/jpeg", "image/png", "image/webp"].includes(image.type)) {
    return fail("Escolha uma imagem JPG, PNG ou WebP de até 2 MB.");
  }
  const header = Buffer.from(await image.slice(0, 12).arrayBuffer());
  const matchesType = {
    "image/jpeg": header.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])),
    "image/png": header.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
    "image/webp": header.toString("ascii", 0, 4) === "RIFF" && header.toString("ascii", 8, 12) === "WEBP",
  }[image.type];
  if (!matchesType) return fail("O conteúdo do arquivo não corresponde ao formato da imagem.");
  const { error } = await supabase.storage.from(backgroundBucket)
    .upload(`${user.id}/background`, image, { upsert: true, contentType: image.type, cacheControl: "0" });
  return error ? fail("Não foi possível enviar a imagem.") : saved("Imagem salva.");
}

export async function removeBackground() {
  const { supabase, user } = await requireCurrentUser();
  const { error } = await supabase.storage.from(backgroundBucket).remove([`${user.id}/background`]);
  return error ? fail("Não foi possível remover a imagem.") : saved("Imagem removida.");
}
