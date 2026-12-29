import { directionInput, scheduleInput, type Entry, type NamedItem, type SeriesAdjustment } from "./model.ts";
import { monthAtOffset, monthlySummary, occurrenceKey, type Occurrence } from "./period.ts";

export type StatementQuery = Record<string, string | string[] | undefined>;

function classFilter(value: StatementQuery[string], items: NamedItem[]) {
  if (value === "sem") return value;
  return items.find((item) => item.id === value)?.id ?? "";
}

export function statementFilters(query: StatementQuery, categories: NamedItem[], types: NamedItem[]) {
  return {
    conferencia: query.conferencia === "pendente" || query.conferencia === "confirmado" ? query.conferencia : "",
    natureza: directionInput.safeParse(query.natureza).data ?? "",
    modalidade: scheduleInput.safeParse(query.modalidade).data ?? "",
    categoria: classFilter(query.categoria, categories),
    tipo: classFilter(query.tipo, types),
    descricao: typeof query.descricao === "string" ? query.descricao.trim().slice(0, 120) : "",
  };
}

export type StatementFilters = ReturnType<typeof statementFilters>;

export function statementHref(month: string, filters?: Partial<StatementFilters>, year?: number) {
  const params = new URLSearchParams({ mes: month });
  if (year !== undefined) params.set("ano", String(year));
  for (const [name, value] of Object.entries(filters ?? {})) {
    if (value) params.set(name, value);
  }
  return `/extrato?${params}`;
}

function normalizedDescription(text: string) {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR");
}

export function confirmationSummary(rows: Occurrence[], records: { entry_id: string; applies_on: string }[]) {
  const keys = new Set(records.map(record => record.entry_id + ":" + record.applies_on.slice(0, 7)));
  const confirmed = new Set<string>();
  const totals = { income: 0, expense: 0 };
  for (const item of rows) {
    const key = occurrenceKey(item);
    if (!keys.has(key)) continue;
    confirmed.add(key);
    totals[item.direction] += item.amount_cents;
  }
  return { confirmed, ...totals, balance: totals.income - totals.expense, pending: rows.length - confirmed.size };
}

export function filterOccurrences(occurrences: Occurrence[], filters: StatementFilters, confirmed?: Set<string>) {
  const description = normalizedDescription(filters.descricao);
  return occurrences.filter((item) => (
    (!filters.conferencia || confirmed?.has(occurrenceKey(item)) === (filters.conferencia === "confirmado"))
    && (!filters.natureza || item.direction === filters.natureza)
    && (!filters.modalidade || item.schedule === filters.modalidade)
    && (!filters.categoria || (item.category_id ?? "sem") === filters.categoria)
    && (!filters.tipo || (item.entry_type_id ?? "sem") === filters.tipo)
    && (!description || normalizedDescription(item.description).includes(description))
  ));
}

export function statementHistoryYears(entries: Entry[], today: string, requested: StatementQuery[string]) {
  const currentYear = Number(today.slice(0, 4));
  let first = currentYear;
  let latest = currentYear;
  for (const entry of entries) {
    const startMonth = entry.starts_on.slice(0, 7);
    const startYear = Number(startMonth.slice(0, 4));
    const cutoff = entry.ends_on?.slice(0, 7);
    let lastMonth = cutoff ?? startMonth;
    if (entry.installment_count !== null) {
      const lastInstallment = monthAtOffset(startMonth, entry.installment_count - 1);
      lastMonth = cutoff && cutoff < lastInstallment ? cutoff : lastInstallment;
    }
    first = Math.min(first, startYear);
    latest = Math.max(latest, Number(lastMonth.slice(0, 4)));
  }
  const requestedYear = typeof requested === "string" && /^\d{4}$/.test(requested) ? Number(requested) : currentYear;
  return { year: Math.max(first, Math.min(latest, requestedYear)), first, latest };
}

export function statementHistory(entries: Entry[], adjustments: SeriesAdjustment[], year: number, today: string) {
  const currentMonth = today.slice(0, 7);
  const dated = entries.filter((entry) => entry.schedule !== "monthly" || entry.ends_on);
  const open = entries.filter((entry) => entry.schedule === "monthly" && !entry.ends_on);
  const occurrences: Occurrence[] = [];

  for (let number = 12; number >= 1; number--) {
    const month = `${year}-${String(number).padStart(2, "0")}`;
    const active = month <= currentMonth ? entries : [...dated, ...open.filter((entry) => entry.starts_on === month + "-01")];
    occurrences.push(...monthlySummary(active, month, adjustments).occurrences);
  }
  return occurrences;
}
