import assert from "node:assert/strict";
import test, { mock } from "node:test";
import { entryAmount } from "../lib/personal/model.ts";
import { currentFinancialDate, monthAtOffset, monthlySummary, selectedMonth } from "../lib/personal/period.ts";

function entry(id, properties) {
  return {
    id, description: id, direction: "expense", amount_cents: 10000, starts_on: "2026-11-01", ends_on: null,
    created_at: "2026-11-02T12:00:00Z", schedule: "once", installment_count: null, category_id: null, entry_type_id: null,
    ...properties,
  };
}

function months(from, count) {
  return Array.from({ length: count }, (_, index) => monthAtOffset(from, index));
}

test("converts typed amounts to exact cents without floating point drift", () => {
  for (const [typed, cents] of [
    ["0,1", 10], ["0,29", 29], ["0.07", 7], ["19,99", 1999], ["1.234,56", 123456], ["1234.5", 123450],
    ["1.000", 100000], ["10.000.000,00", 1000000000],
  ]) assert.equal(entryAmount.parse(typed), cents, typed);
  for (const typed of ["0", "0,00", "1,234", "-5", "1e3", "10.000.000,01", "abc"]) {
    assert.ok(!entryAmount.safeParse(typed).success, typed);
  }
  assert.notEqual(0.29 * 100, 29, "the float path this conversion avoids");
});

test("counts installments only inside the plan and always adds up to the exact total", () => {
  const plan = entry("compra", { amount_cents: 1000, schedule: "installments", installment_count: 3 });
  const counted = months("2026-09", 12).map((month) => [month, monthlySummary([plan], month).expense]);
  assert.deepEqual(counted.filter(([, cents]) => cents > 0), [["2026-11", 333], ["2026-12", 333], ["2027-01", 334]]);
  assert.equal(counted.reduce((sum, [, cents]) => sum + cents, 0), 1000);
});

test("never counts a recurrence before its start and creates one occurrence per month on every query", () => {
  const rent = entry("aluguel", { schedule: "monthly", amount_cents: 150000 });
  const salary = entry("salario", { schedule: "monthly", direction: "income", amount_cents: 500000, starts_on: "2027-01-01" });
  assert.equal(monthlySummary([rent, salary], "2026-10").expense, 0);
  assert.equal(monthlySummary([rent, salary], "2026-12").income, 0);
  for (const month of months("2026-11", 36)) {
    const first = monthlySummary([rent, salary], month);
    const again = monthlySummary([rent, salary], month);
    assert.equal(first.occurrences.filter(({ id }) => id === "aluguel").length, 1, month);
    assert.deepEqual(again, first, `consulting ${month} twice gives the same result`);
  }
});

test("keeps earlier months intact when a recurrence ends or changes from a month forward", () => {
  const rent = entry("aluguel", { schedule: "monthly", amount_cents: 150000, ends_on: "2027-02-01" });
  const change = { entry_id: "aluguel", applies_on: "2027-01-01", scope: "forward", deleted: false,
    description: "Aluguel reajustado", amount_cents: 160000, category_id: null, entry_type_id: null };
  const totals = months("2026-11", 6).map((month) => monthlySummary([rent], month, [change]).expense);
  assert.deepEqual(totals, [150000, 150000, 160000, 160000, 0, 0]);
});

test("uses the São Paulo calendar for the current month", () => {
  mock.timers.enable({ apis: ["Date"], now: Date.UTC(2027, 0, 1, 2, 30) });
  try {
    assert.equal(currentFinancialDate(), "2026-12-31", "23:30 on Dec 31 in São Paulo is still December");
    assert.equal(selectedMonth(undefined, currentFinancialDate()), "2026-12");
  } finally {
    mock.timers.reset();
  }
  assert.equal(selectedMonth("2027-13", "2026-12-31"), "2026-12");
  assert.equal(selectedMonth("2027-02", "2026-12-31"), "2027-02");
});
