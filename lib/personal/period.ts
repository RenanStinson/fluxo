import type { Entry, NewEntry, SeriesAdjustment } from "./model";

export const firstMonth = "1900-01";
export const lastMonth = "9999-12";
export const financialMonthPattern = /^(19\d\d|[2-9]\d{3})-(0[1-9]|1[0-2])$/;

const todayInBrazil = new Intl.DateTimeFormat("en-CA", {
  year: "numeric", month: "2-digit", day: "2-digit", timeZone: "America/Sao_Paulo",
});
const monthInBrazil = new Intl.DateTimeFormat("pt-BR", { year: "numeric", month: "long", timeZone: "UTC" });

export function currentFinancialDate() {
  return todayInBrazil.format(new Date());
}

export function selectedMonth(value: string | string[] | undefined, today: string) {
  if (typeof value === "string" && financialMonthPattern.test(value)) return value;
  return today.slice(0, 7);
}

export function adjacentMonth(month: string, offset: -1 | 1) {
  if (month === firstMonth && offset === -1 || month === lastMonth && offset === 1) return null;
  return monthAtOffset(month, offset);
}

export function monthAtOffset(month: string, offset: number) {
  const [year, number] = month.split("-").map(Number);
  return new Date(Date.UTC(year, number - 1 + offset, 1)).toISOString().slice(0, 7);
}

export function formatCompetence(month: string) {
  return monthInBrazil.format(new Date(month + "-01"));
}

function monthIndex(month: string) {
  const [year, number] = month.split("-").map(Number);
  return year * 12 + number;
}

export function installmentPlan(totalCents: number, count: number, startMonth: string) {
  if (!financialMonthPattern.test(startMonth) || !Number.isSafeInteger(count) || count < 2
    || count > totalCents || count > monthIndex(lastMonth) - monthIndex(startMonth) + 1) return null;

  const regularCents = Math.floor(totalCents / count);
  return { regularCents, lastCents: regularCents + totalCents % count };
}

export function occurrenceInMonth<T extends NewEntry & { ends_on: string | null }>(entry: T, month: string) {
  const startMonth = entry.starts_on.slice(0, 7);
  const monthsSinceStart = monthIndex(month) - monthIndex(startMonth);
  if (monthsSinceStart < 0 || entry.schedule === "once" && monthsSinceStart !== 0) return null;
  if (entry.ends_on && month > entry.ends_on.slice(0, 7)) return null;

  if (entry.schedule === "installments") {
    const count = entry.installment_count ?? 0;
    if (monthsSinceStart >= count) return null;
    const plan = installmentPlan(entry.amount_cents, count, startMonth);
    if (!plan) return null;
    const installment = monthsSinceStart + 1;
    return { ...entry, competence: month, amount_cents: installment === count ? plan.lastCents : plan.regularCents, installment };
  }

  return { ...entry, competence: month, installment: null };
}

export type Occurrence = NonNullable<ReturnType<typeof occurrenceInMonth<Entry>>>;

export function occurrenceKey(item: Occurrence) {
  return item.id + ":" + item.competence;
}

/** Months a page reads. Without `from`, the whole history up to `to` is read. */
export type FinancialPeriod = { from?: string; to: string };

function periodStart({ from, to }: FinancialPeriod) {
  if (!financialMonthPattern.test(to) || from !== undefined && (!financialMonthPattern.test(from) || from > to)) {
    throw new Error("Período financeiro inválido.");
  }
  return from && `${from}-01`;
}

/**
 * Whether an entry may have an occurrence in the period. Mirrors `entryPeriodFilters`, which applies the
 * same rule in the database query; finished installment series without `ends_on` are kept (harmless extra rows).
 */
export function entryMayOccurIn(entry: Pick<Entry, "starts_on" | "ends_on" | "schedule">, period: FinancialPeriod) {
  const start = periodStart(period);
  if (entry.starts_on > `${period.to}-01`) return false;
  if (!start) return true;
  return entry.starts_on >= start || (entry.ends_on !== null ? entry.ends_on >= start : entry.schedule !== "once");
}

/** PostgREST filters equivalent to `entryMayOccurIn`: `startsBy` for `.lte("starts_on")`, `overlaps` for `.or()`. */
export function entryPeriodFilters(period: FinancialPeriod) {
  const start = periodStart(period);
  return {
    startsBy: `${period.to}-01`,
    overlaps: start ? `starts_on.gte.${start},ends_on.gte.${start},and(ends_on.is.null,schedule.neq.once)` : null,
  };
}

export function monthlySummary(entries: Entry[], month: string, adjustments: SeriesAdjustment[] = []) {
  const occurrences: Occurrence[] = [];
  const totals = { income: 0, expense: 0 };
  const changesByEntry = new Map<string, SeriesAdjustment>();
  const date = month + "-01";

  for (const change of adjustments) {
    if (change.applies_on > date || change.scope === "month" && change.applies_on !== date) continue;
    const current = changesByEntry.get(change.entry_id);
    if (!current || change.scope === "month" || current.scope === "forward" && change.applies_on > current.applies_on) {
      changesByEntry.set(change.entry_id, change);
    }
  }

  for (const entry of entries) {
    const occurrence = occurrenceInMonth(entry, month);
    const change = changesByEntry.get(entry.id);
    if (!occurrence || change?.deleted) continue;
    if (change) {
      occurrence.description = change.description;
      occurrence.amount_cents = change.amount_cents;
      occurrence.category_id = change.category_id;
      occurrence.entry_type_id = change.entry_type_id;
    }
    occurrences.push(occurrence);
    totals[entry.direction] += occurrence.amount_cents;
  }

  occurrences.sort((a, b) => b.created_at.localeCompare(a.created_at) || a.id.localeCompare(b.id));
  return { occurrences, ...totals, balance: totals.income - totals.expense };
}
