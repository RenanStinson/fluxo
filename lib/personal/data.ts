import "server-only";

import { prepareRules, type ClassificationRule } from "./classification";
import { cache } from "react";
import { requireCurrentUser } from "@/lib/auth/session";
import type { Appearance, Category, Entry, EntryTemplate, EntryType, SeriesAdjustment } from "./model";
import { entryPeriodFilters, type FinancialPeriod } from "./period";

export const backgroundBucket = "personal-backgrounds";

/** Session and workspace of the request, shared by the (espaco) layout and its page. */
export const personalWorkspace = cache(async () => {
  const context = await requireCurrentUser();
  const { error } = await context.supabase.rpc("ensure_personal_workspace");
  if (error) throw new Error("Não foi possível preparar o espaço pessoal.");
  return context;
});

export type WorkspaceContext = Awaited<ReturnType<typeof personalWorkspace>>;

export async function readAppearance({ supabase, user }: WorkspaceContext) {
  const [result, files] = await Promise.all([
    supabase.from("personal_workspaces").select("theme, accent_color, card_opacity")
      .eq("user_id", user.id).single<Appearance>(),
    supabase.storage.from(backgroundBucket).list(user.id, { limit: 1, search: "background" }),
  ]);
  if (result.error || files.error) throw new Error("Não foi possível carregar a aparência.");
  const background = files.data.find(({ name }) => name === "background");
  return { ...result.data, backgroundVersion: background?.updated_at ?? background?.id };
}

async function readPersonalItems<Item>({ supabase, user }: WorkspaceContext,
  table: "personal_categories" | "personal_entry_types" | "personal_entry_templates", columns: string,
) {
  const items: Item[] = [];
  for (let offset = 0; ; offset += 100) {
    const { data, error } = await supabase.from(table).select(columns)
      .eq("user_id", user.id).order(table === "personal_entry_templates" ? "description" : "name").order("id").range(offset, offset + 99).returns<Item[]>();
    if (error) throw new Error(table === "personal_entry_templates"
      ? "Não foi possível carregar os modelos de lançamento." : "Não foi possível carregar categorias ou tipos.");
    items.push(...data);
    if (data.length < 100) return items;
  }
}

export async function readPreparedRules(workspace: WorkspaceContext) {
  const [rules, categories, types] = await Promise.all([
    readRules(workspace), readCategories(workspace), readEntryTypes(workspace),
  ]);
  return prepareRules(rules, categories, types);
}

export async function readRules({ supabase, user }: WorkspaceContext) {
  const rules: ClassificationRule[] = [];
  for (let offset = 0; ; offset += 100) {
    const { data, error } = await supabase.from("personal_classification_rules")
      .select("id, pattern, direction, priority, active, category_id, entry_type_id")
      .eq("user_id", user.id).order("priority").range(offset, offset + 99).returns<ClassificationRule[]>();
    if (error) throw new Error("Não foi possível consultar as regras de classificação.");
    rules.push(...data);
    if (data.length < 100) return rules;
  }
}

export function readEntryTemplates(workspace: WorkspaceContext) {
  return readPersonalItems<EntryTemplate>(workspace, "personal_entry_templates",
    "id, description, direction, schedule, category_id, entry_type_id");
}

export function readEntryTypes(workspace: WorkspaceContext) {
  return readPersonalItems<EntryType>(workspace, "personal_entry_types", "id, name, direction, active");
}

export function readCategories(workspace: WorkspaceContext) {
  return readPersonalItems<Category>(workspace, "personal_categories", "id, name, usage_scope, active, color, icon");
}

export async function readSeries(workspace: WorkspaceContext, period: FinancialPeriod, view: "all" | "commitments") {
  const { supabase, user } = workspace;
  const month = period.to;
  const filters = entryPeriodFilters(period);
  const entries = async () => {
    const items: Entry[] = [];
    for (let offset = 0; ; offset += 100) {
      let query = supabase.from("personal_entries")
        .select("id, created_at, description, direction, amount_cents, starts_on, ends_on, schedule, installment_count, category_id, entry_type_id")
        .eq("user_id", user.id).lte("starts_on", filters.startsBy);
      if (filters.overlaps) query = query.or(filters.overlaps);
      if (view === "commitments") query = query.eq("direction", "expense").in("schedule", ["monthly", "installments"]);
      const { data, error } = await query.order("starts_on", { ascending: false }).order("created_at", { ascending: false }).order("id")
        .range(offset, offset + 99).returns<Entry[]>();
      if (error) throw new Error("Não foi possível carregar os lançamentos.");
      items.push(...data);
      if (data.length < 100) return items;
    }
  };
  const adjustments = async () => {
    const items: SeriesAdjustment[] = [];
    for (let offset = 0; ; offset += 100) {
      let query = supabase.from("personal_entry_adjustments")
        .select("entry_id, applies_on, scope, deleted, description, amount_cents, category_id, entry_type_id")
        .eq("user_id", user.id);
      // Later removals can move the final installment even outside the selected window.
      if (view === "commitments") {
        query = query.eq("direction", "expense")
          .or(`applies_on.lte.${month}-01,and(schedule.eq.installments,deleted.eq.true)`);
      } else {
        query = query.lte("applies_on", month + "-01");
      }
      const { data, error } = await query.order("applies_on").order("entry_id").order("scope")
        .range(offset, offset + 99).returns<SeriesAdjustment[]>();
      if (error) throw new Error("Não foi possível carregar as alterações das séries.");
      items.push(...data);
      if (data.length < 100) return items;
    }
  };
  const [records, changes] = await Promise.all([entries(), adjustments()]);
  return { entries: records, adjustments: changes };
}

export function readCommitments(workspace: WorkspaceContext, period: FinancialPeriod) {
  return readSeries(workspace, period, "commitments");
}

export async function readFinancialData(workspace: WorkspaceContext, period: FinancialPeriod) {
  const [categories, types, series] = await Promise.all([
    readCategories(workspace),
    readEntryTypes(workspace),
    readSeries(workspace, period, "all"),
  ]);
  return { categories, types, ...series };
}

export async function readConfirmations({ supabase, user }: WorkspaceContext, from: string, to: string) {
  const records: { entry_id: string; applies_on: string }[] = [];
  for (let offset = 0; ; offset += 100) {
    const { data, error } = await supabase.from("personal_confirmations")
      .select("entry_id, applies_on").eq("user_id", user.id)
      .gte("applies_on", from + "-01").lte("applies_on", to + "-01")
      .order("applies_on").order("entry_id").range(offset, offset + 99);
    if (error) throw new Error("Não foi possível carregar a conferência. Atualize a página.");
    records.push(...data);
    if (data.length < 100) return records;
  }
}
