import "server-only";

import { cache } from "react";
import { requireCurrentUser } from "@/lib/auth/session";
import type { Appearance, Category, Entry, EntryType, NamedItem, SeriesAdjustment } from "./model";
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

async function readNamedItems<Item extends NamedItem>({ supabase, user }: WorkspaceContext,
  table: "personal_categories" | "personal_entry_types", columns: string,
) {
  const items: Item[] = [];
  for (let offset = 0; ; offset += 100) {
    const { data, error } = await supabase.from(table).select(columns)
      .eq("user_id", user.id).order("name").order("id").range(offset, offset + 99).returns<Item[]>();
    if (error) throw new Error("Não foi possível carregar categorias ou tipos.");
    items.push(...data);
    if (data.length < 100) return items;
  }
}

export function readEntryTypes(workspace: WorkspaceContext) {
  return readNamedItems<EntryType>(workspace, "personal_entry_types", "id, name, direction, active");
}

export function readCategories(workspace: WorkspaceContext) {
  return readNamedItems<Category>(workspace, "personal_categories", "id, name, usage_scope, active, color, icon");
}

/** Entries that may occur in the period, with the series changes due by its last month. */
export async function readFinancialData(workspace: WorkspaceContext, period: FinancialPeriod) {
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
      const { data, error } = await supabase.from("personal_entry_adjustments")
        .select("entry_id, applies_on, scope, deleted, description, amount_cents, category_id, entry_type_id")
        .eq("user_id", user.id).lte("applies_on", month + "-01").order("applies_on").order("entry_id").order("scope")
        .range(offset, offset + 99).returns<SeriesAdjustment[]>();
      if (error) throw new Error("Não foi possível carregar as alterações das séries.");
      items.push(...data);
      if (data.length < 100) return items;
    }
  };
  const [categories, types, records, changes] = await Promise.all([
    readCategories(workspace),
    readEntryTypes(workspace),
    entries(),
    adjustments(),
  ]);
  return { categories, types, entries: records, adjustments: changes };
}
