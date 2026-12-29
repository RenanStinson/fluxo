import type { Category, Entry, SeriesAdjustment } from "./model.ts";
import { futureCommitments } from "./commitments.ts";
import { categoryLimit, expensesByCategory } from "./overview.ts";
import { adjacentMonth, monthlySummary, occurrenceKey, type Occurrence } from "./period.ts";
import { confirmationSummary } from "./statement.ts";

type Categories = Pick<Category, "id" | "name" | "color">[];

export function expenseChanges(current: Occurrence[], previous: Occurrence[], categories: Categories) {
  // Compare every category before ranking. "Outras" on the dashboard can contain different categories each month.
  const changes = new Map<string, { key: string; name: string; before: number; after: number }>();
  function collect(rows: Occurrence[], side: "before" | "after") {
    for (const { key, name, cents } of expensesByCategory(rows, categories, categories.length + 1)) {
      const change = changes.get(key) ?? { key, name, before: 0, after: 0 };
      change[side] = cents;
      changes.set(key, change);
    }
  }
  collect(previous, "before");
  collect(current, "after");
  return [...changes.values()]
    .map(item => ({ ...item, difference: item.after - item.before }))
    .filter(item => item.difference !== 0)
    .sort((a, b) => Math.abs(b.difference) - Math.abs(a.difference) || a.name.localeCompare(b.name, "pt-BR"))
    .slice(0, categoryLimit);
}

export function closingPeriod(month: string) {
  return { from: adjacentMonth(month, -1) ?? month, to: adjacentMonth(month, 1) ?? month };
}

export function monthClosing(month: string, data: {
  entries: Entry[];
  adjustments: SeriesAdjustment[];
  categories: Categories;
}, confirmations: Parameters<typeof confirmationSummary>[1]) {
  const { entries, adjustments, categories } = data;
  const previous = adjacentMonth(month, -1);
  const next = adjacentMonth(month, 1);
  const { occurrences, balance } = monthlySummary(entries, month, adjustments);
  const review = confirmationSummary(occurrences, confirmations);
  const pending = { income: 0, expense: 0 };
  for (const item of occurrences) {
    if (!review.confirmed.has(occurrenceKey(item))) pending[item.direction] += item.amount_cents;
  }
  return {
    count: occurrences.length, balance, confirmed: review.balance, difference: balance - review.balance,
    pending: { ...pending, count: review.pending },
    previous,
    changes: previous ? expenseChanges(occurrences, monthlySummary(entries, previous, adjustments).occurrences, categories) : [],
    commitments: next ? futureCommitments([next], entries, adjustments)[0] : null,
  };
}
