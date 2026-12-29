import { z } from "zod";
import { entryInput, type Entry, type SeriesAdjustment } from "./model.ts";
import { adjacentMonth, monthAtOffset, monthlySummary, occurrenceInMonth } from "./period.ts";

export const horizons = ["3", "6", "12"] as const;
const horizonInput = z.enum(horizons).catch("3");

export function commitmentWindow(today: string, requested: unknown) {
  const horizon = horizonInput.parse(requested);
  const months: string[] = [];
  let month = adjacentMonth(today.slice(0, 7), 1);
  while (month && months.length < Number(horizon)) {
    months.push(month);
    month = adjacentMonth(month, 1);
  }
  return { horizon, months };
}

/** Each month stands on its own, exactly as in the statement. */
export function monthlyProjection(months: string[], entries: Entry[], adjustments: SeriesAdjustment[]) {
  const periods = months.map(month => ({ month, ...monthlySummary(entries, month, adjustments) }));
  const firstDeficit = periods.find(period => period.balance < 0);
  return { periods, firstDeficit };
}

export type ProjectionBalance = { month: string; balance: number };

export function purchaseInput(months: string[]) {
  return z.object({
    description: z.string().trim().optional(),
    amount: z.string(),
    competence: z.string().refine(month => months.includes(month), "Escolha um mês da projeção."),
    schedule: z.enum(["once", "installments"], { error: "Escolha a forma de pagamento." }),
    installment_count: z.string().optional(),
  }).transform((input): z.input<typeof entryInput> => ({
    ...input, direction: "expense", description: input.description || "Compra",
    category_id: "", entry_type_id: "",
  })).pipe(entryInput);
}

export type SimulatedPurchase = z.output<ReturnType<typeof purchaseInput>>;

export function simulatePurchase(periods: ProjectionBalance[], purchase: SimulatedPurchase) {
  const entry = { ...purchase, ends_on: null };
  const comparison = periods.map(({ month, balance }) => {
    const occurrence = occurrenceInMonth(entry, month);
    const cost = occurrence?.amount_cents ?? 0;
    return { month, balance, cost, after: balance - cost, installment: occurrence?.installment };
  });
  // Existing deficits stay visible in the comparison but are not attributed to the new purchase.
  const firstDeficit = comparison.find(period => period.balance >= 0 && period.after < 0);
  const outside = purchase.amount_cents - comparison.reduce((sum, period) => sum + period.cost, 0);
  const end = monthAtOffset(purchase.starts_on.slice(0, 7), (purchase.installment_count ?? 1) - 1);
  return { comparison, firstDeficit, outside, end };
}

function finalInstallments(entries: Entry[], adjustments: SeriesAdjustment[]) {
  const removed = new Set(adjustments.filter(change => change.deleted)
    .map(change => change.entry_id + ":" + change.applies_on.slice(0, 7)));
  const finalMonths = new Map<string, string>();
  for (const entry of entries) {
    if (entry.schedule !== "installments" || !entry.installment_count) continue;
    const start = entry.starts_on.slice(0, 7);
    let end = monthAtOffset(start, entry.installment_count - 1);
    if (entry.ends_on && entry.ends_on.slice(0, 7) < end) end = entry.ends_on.slice(0, 7);
    while (end > start && removed.has(entry.id + ":" + end)) end = monthAtOffset(end, -1);
    if (!removed.has(entry.id + ":" + end)) finalMonths.set(entry.id, end);
  }
  return finalMonths;
}

export function futureCommitments(months: string[], entries: Entry[], adjustments: SeriesAdjustment[]) {
  const expenses = entries.filter(entry => entry.direction === "expense" && entry.schedule !== "once");
  const finalMonths = finalInstallments(expenses, adjustments);
  return months.map(month => {
    const { expense, occurrences } = monthlySummary(expenses, month, adjustments);
    const items = occurrences.map(item => ({
      id: item.id, description: item.description, cents: item.amount_cents,
      installment: item.installment, count: item.installment_count, finalMonth: finalMonths.get(item.id),
    }));
    return { month, total: expense, items };
  });
}
