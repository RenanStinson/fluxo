import assert from "node:assert/strict";
import test from "node:test";
import { commitmentWindow, purchaseInput, simulatePurchase, monthlyProjection } from "../lib/personal/commitments.ts";
import { monthlySummary } from "../lib/personal/period.ts";

const { months } = commitmentWindow("2026-10-30", "6");
const scenario = { amount: "1.200,03", competence: "2026-11", schedule: "installments", installment_count: "4" };
const schema = purchaseInput(months);
const cash = { ...scenario, amount: "10,00", schedule: "once", competence: "2026-12" };
const balances = months.map(month => ({ month, balance: 30000 }));

test("one-off simulation only changes the chosen period and leaves the actual projection untouched", () => {
  const original = structuredClone(balances);
  const expense = schema.parse({ ...cash, direction: "income", description: "  Livros  ", user_id: "other" });
  assert.equal(expense.direction, "expense");
  assert.equal(expense.description, "Livros");
  assert.equal(expense.installment_count, null);
  assert.equal(expense.amount_cents, 1000);
  assert.equal(Object.hasOwn(expense, "id"), false);
  assert.equal(Object.hasOwn(expense, "user_id"), false);
  const preview = simulatePurchase(balances, expense);
  assert.deepEqual(preview.comparison.map(row => row.after), [30000,29000,30000,30000,30000,30000]);
  assert.equal(preview.end, "2026-12");
  assert.equal(preview.firstDeficit, undefined);
  assert.deepEqual(balances, original);
});

test("installments cross a year and reconcile exactly with the statement including the last cents", () => {
  const entry = schema.parse(scenario);
  const { comparison, firstDeficit, outside, end } = simulatePurchase(balances, entry);
  assert.equal(firstDeficit.month, "2027-02");
  assert.equal(firstDeficit.after, -3);
  assert.equal(end, "2027-02");
  assert.equal(outside, 0);
  assert.deepEqual(comparison.map(row => row.cost), [30000,30000,30000,30003,0,0]);
  const committed = { ...entry, id: "paid", created_at: "2026-11-01", ends_on: null };
  for (const row of comparison) assert.equal(row.cost, monthlySummary([committed], row.month).expense);
});

test("handles truncated windows and distinguishes a new deficit from a preexisting one", () => {
  const entry = schema.parse({ ...scenario, competence: "2027-01" });
  const cut = simulatePurchase(balances.slice(0, 3), entry);
  assert.equal(cut.outside, 90003);
  assert.equal(cut.end, "2027-04");
  assert.equal(cut.firstDeficit, undefined);
  const real = monthlyProjection(months, [], []);
  real.periods[0].balance = -10;
  const atZero = simulatePurchase(real.periods, schema.parse(scenario));
  assert.equal(atZero.firstDeficit.month, "2026-12");
  assert.equal(atZero.comparison[0].after, -30010);
  assert.equal(real.periods[0].balance, -10);
});

test("only valid expenses starting in the selected window can be reviewed", () => {
  for (const bad of [{ amount: "" }, { amount: "0" }, { amount: "-0,01" }, { amount: "0,03" },
    { installment_count: "1" }, { installment_count: "2,5" }, { schedule: "monthly" },
    { competence: "2026-10" }, { competence: "2027-09" }, { description: "a".repeat(121) }]) {
    assert.equal(schema.safeParse({ ...scenario, ...bad }).success, false, JSON.stringify(bad));
  }
  assert.equal(purchaseInput(["9999-12"]).safeParse({ ...scenario, competence: "9999-12" }).success, false);
  assert.equal(schema.safeParse({ ...cash, amount: "0,01" }).success, true);
});
