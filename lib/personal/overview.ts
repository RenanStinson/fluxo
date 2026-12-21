import type { Category, Entry, SeriesAdjustment } from "./model.ts";
import { firstMonth, lastMonth, monthAtOffset, monthlySummary, type FinancialPeriod, type Occurrence } from "./period.ts";

export const historyLength = 12;
export const categoryLimit = 5;

/** Months the dashboard reads: the history window ending at `month` plus the forecast month. */
export function dashboardPeriod(month: string): FinancialPeriod {
  const from = monthAtOffset(month, 1 - historyLength);
  const to = monthAtOffset(month, 1);
  return { from: from < firstMonth ? firstMonth : from, to: month === lastMonth ? lastMonth : to };
}

export type MonthTotals = { month: string; income: number; expense: number; balance: number };

/** Totals of the `length` months that end at `month`, oldest first, including projected occurrences. */
export function monthlyHistory(entries: Entry[], adjustments: SeriesAdjustment[], month: string, length = historyLength) {
  const history: MonthTotals[] = [];
  for (let offset = 1 - length; offset <= 0; offset++) {
    const current = monthAtOffset(month, offset);
    if (current < firstMonth) continue;
    const { income, expense, balance } = monthlySummary(entries, current, adjustments);
    history.push({ month: current, income, expense, balance });
  }
  return history;
}

export type CategorySlice = { key: string; name: string; color: string; cents: number; share: number };

export const uncategorized = { key: "sem", name: "Sem categoria", color: "#8a9a90" };
export const otherCategories = { key: "outras", name: "Outras", color: "#5f6f66" };

/** Expenses of the month grouped by category: the largest `limit` categories, then the rest summed as "Outras". */
export function expensesByCategory(occurrences: Occurrence[], categories: Pick<Category, "id" | "name" | "color">[],
  limit = categoryLimit): CategorySlice[] {
  const byId = new Map(categories.map((category) => [category.id, category]));
  const totals = new Map<string, number>();
  for (const item of occurrences) {
    if (item.direction !== "expense") continue;
    const key = item.category_id && byId.has(item.category_id) ? item.category_id : uncategorized.key;
    totals.set(key, (totals.get(key) ?? 0) + item.amount_cents);
  }

  const total = [...totals.values()].reduce((sum, cents) => sum + cents, 0);
  const slices = [...totals].map(([key, cents]) => {
    const category = byId.get(key);
    return { key, name: category?.name ?? uncategorized.name, color: category?.color ?? uncategorized.color, cents, share: 0 };
  }).sort((a, b) => b.cents - a.cents || a.name.localeCompare(b.name, "pt-BR"));

  const shown = slices.slice(0, limit);
  const rest = slices.slice(limit).reduce((sum, slice) => sum + slice.cents, 0);
  if (rest > 0) shown.push({ ...otherCategories, cents: rest, share: 0 });
  return shown.map((slice) => ({ ...slice, share: total ? slice.cents / total : 0 }));
}

export const schedules = ["once", "monthly", "installments"] as const;

/** Expenses of the month by modality, with each share of the month's expense total. */
export function expensesBySchedule(occurrences: Occurrence[]) {
  const cents = { once: 0, monthly: 0, installments: 0 };
  for (const item of occurrences) if (item.direction === "expense") cents[item.schedule] += item.amount_cents;
  const total = cents.once + cents.monthly + cents.installments;
  return schedules.map((schedule) => ({ schedule, cents: cents[schedule], share: total ? cents[schedule] / total : 0 }));
}

/** Difference to the previous month and whether it is good news: more income or balance is, more expense is not. */
export function monthChange(current: number, previous: number, kind: "income" | "expense" | "balance") {
  const difference = current - previous;
  const trend = difference === 0 ? "same" : difference > 0 ? "up" : "down";
  const favorable = trend === "same" ? null : (kind === "expense") !== (trend === "up");
  return { difference, trend, favorable } as const;
}

const hourInBrazil = new Intl.DateTimeFormat("en-US", { hour: "numeric", hourCycle: "h23", timeZone: "America/Sao_Paulo" });

export function currentHourInBrazil(now = new Date()) {
  return Number(hourInBrazil.format(now));
}

export function greeting(hour: number, fullName?: string) {
  const firstName = fullName?.trim().split(/\s+/)[0];
  if (!firstName) return "Olá";
  const period = hour >= 5 && hour < 12 ? "Bom dia" : hour >= 12 && hour < 18 ? "Boa tarde" : "Boa noite";
  return `${period}, ${firstName}`;
}

/** One-line reading of the month for the dashboard opening. It never reveals the balance sign while values are hidden. */
export function monthHeadline({ balance, entries, monthName, hidden }: {
  balance: number; entries: number; monthName: string; hidden: boolean;
}) {
  if (hidden) return `Seu resumo de ${monthName} está pronto.`;
  if (!entries) return `Nenhum lançamento em ${monthName} ainda.`;
  if (balance > 0) return `Suas finanças estão no azul em ${monthName}.`;
  if (balance < 0) return `As despesas passaram as receitas em ${monthName}.`;
  return `Receitas e despesas empatam em ${monthName}.`;
}
