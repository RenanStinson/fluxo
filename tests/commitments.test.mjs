import assert from "node:assert/strict";
import test from "node:test";
import { commitmentWindow, futureCommitments, monthlyProjection } from "../lib/personal/commitments.ts";

const rent = {
  id: "rent", description: "Aluguel", direction: "expense", schedule: "monthly",
  starts_on: "2026-10-01", ends_on: "2026-12-01", installment_count: null,
  amount_cents: 150000, created_at: "2026-10-02",
};
const purchase = {
  ...rent, id: "purchase", description: "Compra", starts_on: "2026-11-01", ends_on: null,
  schedule: "installments", installment_count: 4, amount_cents: 120003,
};
const removed = month => ({ entry_id: purchase.id, scope: "month", deleted: true, applies_on: month + "-01" });

test("next months cross the year, validate the horizon and stop at the calendar boundary", () => {
  const today = "2026-10-31";
  for (const value of [undefined, "2", "13", ["6", "12"], "3"]) {
    assert.deepEqual(commitmentWindow(today, value).months, ["2026-11", "2026-12", "2027-01"]);
  }
  for (const value of ["6", "12"]) assert.equal(commitmentWindow(today, value).months.length, Number(value));
  assert.deepEqual(commitmentWindow("9999-11-01", "12").months, ["9999-12"]);
  assert.deepEqual(commitmentWindow("9999-12-01").months, []);
});

test("only recurring expenses and installments count, with overrides, gaps, rounding and empty months", () => {
  const { months } = commitmentWindow("2026-10-01", "6");
  const result = futureCommitments(months, [
    rent, purchase, { ...rent, id: "salary", direction: "income" }, { ...purchase, id: "once", schedule: "once" },
  ], [
    removed("2026-12"),
    { entry_id: rent.id, scope: "month", deleted: false, applies_on: "2026-12-01", description: "Ajustado", amount_cents: 159900 },
  ]);
  assert.deepEqual(result.map(group => group.total), [180000, 159900, 30000, 30003, 0, 0]);
  assert.deepEqual(result[1].items.map(item => item.description), ["Ajustado"]);
  assert.equal(result[2].items[0].installment, 3);
  assert.equal(result[2].items[0].count, 4);
  assert.equal(result[2].items[0].finalMonth, "2027-02");
  assert.deepEqual(result[5].items, []);
});

test("last remaining installment respects deletions beyond the window and early closure", () => {
  const [first] = futureCommitments(["2026-11"], [purchase], [removed("2027-02"), removed("2027-01")]);
  assert.equal(first.items[0].finalMonth, "2026-12");
  const [closed, after] = futureCommitments(["2026-11", "2026-12"], [{ ...purchase, ends_on: "2026-12-01" }], [removed("2026-12")]);
  assert.equal(closed.items[0].finalMonth, "2026-11");
  assert.equal(after.total, 0);
});

test("projection counts one-off and recurring income and expenses, without carrying surplus forward", () => {
  const { months } = commitmentWindow("2026-10-31", "6");
  const salary = { ...rent, id: "salary", direction: "income", amount_cents: 180000 };
  const bonus = { ...salary, id: "bonus", schedule: "once", starts_on: "2026-11-01", amount_cents: 50000 };
  const fee = { ...rent, id: "fee", schedule: "once", starts_on: "2026-12-01", amount_cents: 1 };
  const { periods, firstDeficit } = monthlyProjection(months, [salary, rent, purchase, bonus, fee], []);
  assert.deepEqual(periods.map(row => row.balance), [50000, -1, -30000, -30003, 0, 0]);
  assert.equal(firstDeficit.month, "2026-12");
  assert.equal(firstDeficit.income, 180000);
  assert.equal(firstDeficit.expense, 180001);
  assert.deepEqual(firstDeficit.occurrences.map(item => item.id).sort(), ["fee", "purchase", "rent", "salary"]);
  assert.equal(periods[3].occurrences[0].installment, 4);
  assert.deepEqual(periods[5].occurrences, []);
});

test("projection applies forward and single-month changes, deletions and the end of a series", () => {
  const { months } = commitmentWindow("2026-10-01", "6");
  const salary = { ...rent, id: "salary", direction: "income", ends_on: "2027-01-01", amount_cents: 180000 };
  const { periods, firstDeficit } = monthlyProjection(months, [rent, purchase, salary], [
    removed("2026-12"),
    { entry_id: salary.id, scope: "forward", applies_on: "2026-12-01", deleted: false, amount_cents: 20000, description: "Reajuste" },
    { entry_id: salary.id, scope: "month", applies_on: "2026-12-01", deleted: false, amount_cents: 150000, description: "Exceção" },
  ]);
  assert.deepEqual(periods.map(row => row.balance), [0, 0, -10000, -30003, 0, 0]);
  assert.equal(firstDeficit.month, "2027-01");
  assert.equal(periods[1].occurrences.find(item => item.id === salary.id).description, "Exceção");
  assert.equal(periods[3].income, 0);
});

test("zero income keeps expenses, and a balanced or empty period has no deficit", () => {
  const months = ["2026-11", "2026-12"];
  const result = monthlyProjection(months, [purchase], [removed("2026-11")]);
  assert.equal(result.firstDeficit.month, "2026-12");
  assert.equal(result.firstDeficit.income, 0);
  assert.equal(result.firstDeficit.balance, -30000);
  assert.equal(monthlyProjection(months, [], []).firstDeficit, undefined);
  assert.equal(monthlyProjection(months, [rent, { ...rent, id: "salary", direction: "income" }], []).firstDeficit, undefined);
});
