import assert from "node:assert/strict";
import test from "node:test";
import { dashboardPeriod, monthlyHistory } from "../lib/personal/overview.ts";
import { entryMayOccurIn, entryPeriodFilters, monthAtOffset, monthlySummary } from "../lib/personal/period.ts";

function entry(id, properties) {
  return {
    id, description: id, direction: "expense", amount_cents: 12000, starts_on: "2026-01-01", ends_on: null,
    created_at: "2026-01-02T12:00:00Z", schedule: "once", installment_count: null, category_id: null, entry_type_id: null,
    ...properties,
  };
}

// Every schedule, before, inside and after the windows tested below, ended or not.
const history = [
  entry("avulso-antigo", { starts_on: "2024-03-01" }),
  entry("avulso-no-mes", { starts_on: "2026-06-01" }),
  entry("avulso-futuro", { starts_on: "2027-03-01" }),
  entry("mensal-sem-fim", { schedule: "monthly", starts_on: "2023-05-01", direction: "income", amount_cents: 500000 }),
  entry("mensal-encerrado", { schedule: "monthly", starts_on: "2023-01-01", ends_on: "2024-12-01" }),
  entry("mensal-encerra-no-periodo", { schedule: "monthly", starts_on: "2025-02-01", ends_on: "2026-03-01" }),
  entry("parcelas-antigas", { schedule: "installments", installment_count: 4, starts_on: "2024-01-01" }),
  entry("parcelas-atravessam", { schedule: "installments", installment_count: 10, starts_on: "2025-09-01", amount_cents: 99999 }),
  entry("parcelas-encerradas-antes", { schedule: "installments", installment_count: 12, starts_on: "2024-06-01", ends_on: "2024-08-01" }),
  entry("mensal-futuro", { schedule: "monthly", starts_on: "2027-01-01" }),
];
const adjustments = [
  { entry_id: "mensal-sem-fim", applies_on: "2025-01-01", scope: "forward", deleted: false, description: "Salário novo",
    amount_cents: 600000, category_id: null, entry_type_id: null },
  { entry_id: "parcelas-atravessam", applies_on: "2026-02-01", scope: "month", deleted: true },
];

function monthsOf({ from, to }) {
  const list = [];
  for (let month = from; month <= to; month = monthAtOffset(month, 1)) list.push(month);
  return list;
}

test("the period filter keeps every entry that can occur in the period, so totals never change", () => {
  for (const period of [{ from: "2026-06", to: "2026-06" }, dashboardPeriod("2026-06"), { from: "2025-12", to: "2026-04" }]) {
    const kept = history.filter((item) => entryMayOccurIn(item, period));
    for (const month of monthsOf(period)) {
      assert.deepEqual(monthlySummary(kept, month, adjustments), monthlySummary(history, month, adjustments), month);
    }
  }
  const dashboard = history.filter((item) => entryMayOccurIn(item, dashboardPeriod("2026-06")));
  assert.deepEqual(monthlyHistory(dashboard, adjustments, "2026-06"), monthlyHistory(history, adjustments, "2026-06"));
});

test("the period filter leaves out what cannot occur in it", () => {
  const kept = history.filter((item) => entryMayOccurIn(item, { from: "2026-06", to: "2026-06" })).map(({ id }) => id);
  assert.deepEqual(kept.sort(), [
    "avulso-no-mes", "mensal-sem-fim", "parcelas-antigas", // installments without ends_on are kept: harmless extra row
    "parcelas-atravessam",
  ].sort());
  assert.equal(history.filter((item) => entryMayOccurIn(item, { to: "9999-12" })).length, history.length);
});

test("the dashboard reads twelve months plus the forecast, clamped to the supported calendar", () => {
  assert.deepEqual(dashboardPeriod("2026-06"), { from: "2025-07", to: "2026-07" });
  assert.deepEqual(dashboardPeriod("1900-03"), { from: "1900-01", to: "1900-04" });
  assert.deepEqual(dashboardPeriod("9999-12"), { from: "9999-01", to: "9999-12" });
});

test("the database filters match the rule and reject anything that is not a valid period", () => {
  assert.deepEqual(entryPeriodFilters({ from: "2026-06", to: "2026-07" }), {
    startsBy: "2026-07-01",
    overlaps: "starts_on.gte.2026-06-01,ends_on.gte.2026-06-01,and(ends_on.is.null,schedule.neq.once)",
  });
  assert.deepEqual(entryPeriodFilters({ to: "9999-12" }), { startsBy: "9999-12-01", overlaps: null });
  for (const period of [{ to: "2026-13" }, { from: "2026-07", to: "2026-06" }, { from: "2026-06),or(id.gt.0", to: "2026-07" }]) {
    assert.throws(() => entryPeriodFilters(period), /Período financeiro inválido/);
  }
});
