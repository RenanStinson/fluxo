import assert from "node:assert/strict";
import test from "node:test";
import {
  currentHourInBrazil, expensesByCategory, expensesBySchedule, greeting, monthChange, monthHeadline, monthlyHistory,
} from "../lib/personal/overview.ts";
import { monthlySummary } from "../lib/personal/period.ts";

function entry(id, properties) {
  return {
    id, description: id, direction: "expense", amount_cents: 10000, starts_on: "2026-07-01", ends_on: null,
    created_at: "2026-07-02T12:00:00Z", schedule: "once", installment_count: null, category_id: null, entry_type_id: null,
    ...properties,
  };
}

const categories = ["Moradia", "Mercado", "Transporte", "Lazer", "Saúde", "Educação"]
  .map((name, index) => ({ id: `c${index}`, name, color: `#00000${index}` }));

test("builds six months of history ending at the selected month, with projections", () => {
  const entries = [
    entry("salario", { direction: "income", amount_cents: 500000, schedule: "monthly", starts_on: "2026-08-01" }),
    entry("notebook", { amount_cents: 300000, schedule: "installments", installment_count: 3, starts_on: "2026-11-01" }),
    entry("presente", { amount_cents: 7000, starts_on: "2026-12-01" }),
  ];
  const history = monthlyHistory(entries, [], "2027-01", 6);
  assert.deepEqual(history.map(({ month }) => month), ["2026-08", "2026-09", "2026-10", "2026-11", "2026-12", "2027-01"]);
  assert.deepEqual(history.map(({ income }) => income), [500000, 500000, 500000, 500000, 500000, 500000]);
  assert.deepEqual(history.map(({ expense }) => expense), [0, 0, 0, 100000, 107000, 100000]);
  for (const item of history) assert.equal(item.balance, item.income - item.expense);
  assert.deepEqual(monthlyHistory(entries, [], "1900-02").map(({ month }) => month), ["1900-01", "1900-02"]);
});

test("respects series changes in the history", () => {
  const entries = [entry("aluguel", { amount_cents: 150000, schedule: "monthly", starts_on: "2026-01-01" })];
  const adjustments = [
    { entry_id: "aluguel", applies_on: "2026-05-01", scope: "forward", deleted: false, description: "Aluguel",
      amount_cents: 180000, category_id: null, entry_type_id: null },
    { entry_id: "aluguel", applies_on: "2026-06-01", scope: "month", deleted: true, description: "Aluguel",
      amount_cents: 180000, category_id: null, entry_type_id: null },
  ];
  assert.deepEqual(monthlyHistory(entries, adjustments, "2026-07", 6).map(({ expense }) => expense),
    [150000, 150000, 150000, 180000, 0, 180000]);
});

test("groups the month's expenses by category, keeps five and sums the rest", () => {
  const entries = [
    ...categories.map((category, index) => entry(category.name, { amount_cents: (index + 1) * 1000, category_id: category.id })),
    entry("avulsa", { amount_cents: 500 }),
    entry("apagada", { amount_cents: 900, category_id: "removida" }),
    entry("salario", { direction: "income", amount_cents: 999999, category_id: "c0" }),
  ];
  const { occurrences, expense } = monthlySummary(entries, "2026-07");
  const slices = expensesByCategory(occurrences, categories);
  assert.deepEqual(slices.map(({ name }) => name), ["Educação", "Saúde", "Lazer", "Transporte", "Mercado", "Outras"]);
  assert.deepEqual(slices.map(({ cents }) => cents), [6000, 5000, 4000, 3000, 2000, 1000 + 1400]);
  assert.equal(slices.reduce((sum, { cents }) => sum + cents, 0), expense);
  assert.ok(Math.abs(slices.reduce((sum, { share }) => sum + share, 0) - 1) < 1e-9);
  assert.equal(slices[0].color, "#000005");

  const few = expensesByCategory(monthlySummary([entries[6], entries[0]], "2026-07").occurrences, categories);
  assert.deepEqual(few.map(({ name, cents }) => [name, cents]), [["Moradia", 1000], ["Sem categoria", 500]]);
  assert.deepEqual(expensesByCategory([], categories), []);
});

test("splits the month's expenses by modality", () => {
  const entries = [
    entry("unica", { amount_cents: 2500 }),
    entry("fixa", { amount_cents: 5000, schedule: "monthly" }),
    entry("parcela", { amount_cents: 7500, schedule: "installments", installment_count: 3 }),
    entry("receita", { direction: "income", amount_cents: 90000, schedule: "monthly" }),
  ];
  const result = expensesBySchedule(monthlySummary(entries, "2026-07").occurrences);
  assert.deepEqual(result.map(({ schedule, cents }) => [schedule, cents]), [["once", 2500], ["monthly", 5000], ["installments", 2500]]);
  assert.deepEqual(result.map(({ share }) => share), [0.25, 0.5, 0.25]);
  assert.deepEqual(expensesBySchedule([]).map(({ share }) => share), [0, 0, 0]);
});

test("compares with the previous month and tells whether the change is favorable", () => {
  assert.deepEqual(monthChange(500, 200, "income"), { difference: 300, trend: "up", favorable: true });
  assert.deepEqual(monthChange(500, 200, "expense"), { difference: 300, trend: "up", favorable: false });
  assert.deepEqual(monthChange(-100, 50, "balance"), { difference: -150, trend: "down", favorable: false });
  assert.deepEqual(monthChange(100, 300, "expense"), { difference: -200, trend: "down", favorable: true });
  assert.deepEqual(monthChange(0, 0, "income"), { difference: 0, trend: "same", favorable: null });
});

test("greets by the São Paulo hour with the first name", () => {
  assert.equal(greeting(8, "Ana Maria Souza"), "Bom dia, Ana");
  assert.equal(greeting(12, "Ana"), "Boa tarde, Ana");
  assert.equal(greeting(18, "Ana"), "Boa noite, Ana");
  assert.equal(greeting(3, "Ana"), "Boa noite, Ana");
  assert.equal(greeting(9, undefined), "Olá");
  assert.equal(greeting(9, "   "), "Olá");
  assert.equal(currentHourInBrazil(new Date("2026-12-20T02:30:00Z")), 23);
  assert.equal(currentHourInBrazil(new Date("2026-12-20T15:00:00Z")), 12);
});

test("keeps twelve months of history by default", () => {
  const history = monthlyHistory([entry("fixa", { schedule: "monthly", starts_on: "2026-01-01" })], [], "2026-12");
  assert.equal(history.length, 12);
  assert.equal(history[0].month, "2026-01");
  assert.ok(history.every(({ expense }) => expense === 10000));
});

test("loading series changes up to the next month only affects the forecast", () => {
  const entries = [entry("aluguel", { amount_cents: 150000, schedule: "monthly", starts_on: "2026-01-01" })];
  const nextMonthChange = [{ entry_id: "aluguel", applies_on: "2027-01-01", scope: "forward", deleted: false,
    description: "Aluguel", amount_cents: 165000, category_id: null, entry_type_id: null }];
  assert.equal(monthlySummary(entries, "2026-12", nextMonthChange).expense, 150000);
  assert.equal(monthlySummary(entries, "2027-01", nextMonthChange).expense, 165000);
  assert.deepEqual(monthlyHistory(entries, nextMonthChange, "2026-12", 3).map(({ expense }) => expense), [150000, 150000, 150000]);
});

test("summarizes the month in one line without revealing hidden values", () => {
  const month = { monthName: "dezembro", entries: 3, hidden: false };
  assert.equal(monthHeadline({ ...month, balance: 100 }), "Suas finanças estão no azul em dezembro.");
  assert.equal(monthHeadline({ ...month, balance: -1 }), "As despesas passaram as receitas em dezembro.");
  assert.equal(monthHeadline({ ...month, balance: 0 }), "Receitas e despesas empatam em dezembro.");
  assert.equal(monthHeadline({ ...month, entries: 0, balance: 0 }), "Nenhum lançamento em dezembro ainda.");
  for (const balance of [-500, 0, 500]) {
    assert.equal(monthHeadline({ ...month, balance, hidden: true }), "Seu resumo de dezembro está pronto.");
  }
});
