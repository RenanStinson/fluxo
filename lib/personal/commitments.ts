import { z } from "zod";
import type { Entry, SeriesAdjustment } from "./model.ts";
import { adjacentMonth, monthAtOffset, monthlySummary } from "./period.ts";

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
