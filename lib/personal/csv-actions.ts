"use server";

import { createHash } from "node:crypto";
import { revalidatePath } from "next/cache";
import { releasedFeature } from "@/lib/beta/model";
import { commitInput, previewInput, type CsvRow } from "./csv-input";
import { suggestClassification } from "./classification";
import { confirmedClassifications, batchContent, reviewCsv, reviewTotals, undoInput } from "./csv-review";
import { personalWorkspace, readPreparedRules, readSeries, type WorkspaceContext } from "./data";
import { monthlySummary } from "./period";

const invalid = { ok: false, message: "Atualize a página e confira a conta e os dados do arquivo." } as const;
const duplicate = { ok: false, message: "Este lote já foi importado. Consulte o histórico antes de enviar novamente." } as const;
const stale = { ok: false, message: "O Extrato ou as sugestões mudaram. Volte à etapa anterior e revise novamente antes de importar." } as const;

function refreshFinance() {
  revalidatePath("/extrato");
  revalidatePath("/extrato/importar");
  revalidatePath("/dashboard", "layout");
}

function digest(content: string) {
  return createHash("sha256").update(content).digest("hex");
}

async function prepare(workspace: WorkspaceContext, rows: CsvRow[]) {
  const { user, supabase } = workspace;
  const fingerprint = digest(batchContent(rows));
  const { data, error } = await supabase.from("personal_csv_batches").select("id")
    .eq("user_id", user.id).eq("fingerprint", fingerprint).maybeSingle();
  if (error) throw new Error("Falha ao verificar lote.");
  if (data) return null;

  const keys = rows.flatMap(row => row.ofxKey ? [row.ofxKey] : []);
  const imported = new Set<string>();
  for (let start = 0; start < keys.length; start += 50) {
    const { data, error } = await supabase.from("personal_csv_items").select("ofx_key")
      .eq("user_id", user.id).in("ofx_key", keys.slice(start, start + 50));
    if (error) throw new Error("Falha ao conferir os identificadores OFX.");
    for (const item of data) imported.add(item.ofx_key);
  }

  const months = [...new Set(rows.map(row => row.date.slice(0, 7)))].sort();
  const from = months[0];
  const to = months[months.length - 1];
  const [series, rules] = await Promise.all([
    readSeries(workspace, { from, to }, "all"),
    releasedFeature("FLX-10") ? readPreparedRules(workspace) : [],
  ]);
  function* occurrences() {
    for (const month of months) yield* monthlySummary(series.entries, month, series.adjustments).occurrences;
  }
  const linked = new Set<string>();
  for (let offset = 0; ; offset += 100) {
    const { data, error } = await supabase.from("personal_csv_items").select("entry_id, applies_on")
      .eq("user_id", user.id).gte("applies_on", from + "-01").lte("applies_on", to + "-01")
      .order("applies_on").order("entry_id").range(offset, offset + 99);
    if (error) throw new Error("Falha ao conferir vínculos.");
    for (const item of data) linked.add(item.entry_id + ":" + item.applies_on.slice(0, 7));
    if (data.length < 100) break;
  }
  const review = reviewCsv(rows, occurrences(), linked).map(row => ({
    ...row, alreadyImported: !!row.ofxKey && imported.has(row.ofxKey), suggestion: suggestClassification(rules, row.description, row.direction),
  }));
  return { fingerprint, rows: review, revision: digest(JSON.stringify(review)) };
}

export async function previewCsv(input: unknown) {
  const workspace = await personalWorkspace();
  const parsed = previewInput.safeParse(input);
  if (!releasedFeature("FLX-09") || !releasedFeature("FLX-06") || !parsed.success || parsed.data.owner !== workspace.user.id ||
      (parsed.data.rows[0].ofxKey && !releasedFeature("FLX-11"))) return invalid;
  try {
    const result = await prepare(workspace, parsed.data.rows);
    if (!result) return duplicate;
    return { ok: true as const, review: { rows: result.rows, revision: result.revision } };
  } catch (error) {
    if (error instanceof RangeError) return { ok: false as const, message: "Muitas correspondências. Divida o arquivo em lotes menores." };
    return { ok: false as const, message: "Não foi possível conferir o Extrato. Tente novamente." };
  }
}

export async function commitCsv(input: unknown) {
  const workspace = await personalWorkspace();
  const parsed = commitInput.safeParse(input);
  if (!releasedFeature("FLX-09") || !releasedFeature("FLX-06") || !parsed.success || parsed.data.owner !== workspace.user.id ||
      (parsed.data.rows[0].ofxKey && !releasedFeature("FLX-11"))) return invalid;
  const { owner, rows, revision, choices } = parsed.data;
  let review;
  try {
    review = await prepare(workspace, rows);
  } catch {
    return { ok: false as const, message: "Não foi possível conferir o Extrato. Atualize os dados e tente de novo." };
  }
  if (!review) return duplicate;
  const totals = reviewTotals(review.rows, choices);
  const assignments = confirmedClassifications(review.rows, choices, parsed.data.accepted);
  if (!assignments || review.revision !== revision || !totals || totals.skipped === rows.length) return stale;
  const { data, error } = await workspace.supabase.rpc("import_personal_csv", {
    p_owner: owner, p_fingerprint: review.fingerprint,
    p_rows: rows.map((row, i) => ({
      month: row.date.slice(0, 7) + "-01", description: row.description,
      direction: row.direction, amount_cents: row.cents, choice: choices[i], ofx_key: row.ofxKey, ...assignments[i],
    })),
  });
  if (error?.code === "23505") return { ok: false as const, message: "Lote ou movimentação já vinculados. Atualize o histórico e refaça a revisão." };
  if (error || !data) return stale;
  refreshFinance();
  return { ok: true as const, batch: String(data) };
}

export async function undoCsv(input: unknown) {
  const { user, supabase } = await personalWorkspace();
  const parsed = undoInput.safeParse(input);
  if (!releasedFeature("FLX-09") || !releasedFeature("FLX-06") || !parsed.success || parsed.data.owner !== user.id) return invalid;
  const { owner, batch, review } = parsed.data;
  const { data, error } = await supabase.rpc("undo_personal_csv", { p_owner: owner, p_batch: batch, p_review: review });
  const plan = undoInput.shape.review.unwrap().safeParse(data);
  if (error || !plan.success) return { ok: false as const, message: "O lote está indisponível ou foi alterado. Atualize a lista e revise novamente." };
  if (review) refreshFinance();
  return { ok: true as const, plan: plan.data };
}
