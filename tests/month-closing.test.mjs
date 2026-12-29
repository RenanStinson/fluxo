import assert from "node:assert/strict";
import test from "node:test";
import { closingPeriod, monthClosing } from "../lib/personal/closing.ts";
import { monthlySummary } from "../lib/personal/period.ts";
import { confirmationSummary, filterOccurrences, statementFilters, statementHref } from "../lib/personal/statement.ts";

const expense = {
  id: "rent", description: "Aluguel", direction: "expense", schedule: "monthly",
  starts_on: "2026-12-01", ends_on: null, amount_cents: 90000, installment_count: null,
  category_id: null, entry_type_id: null, created_at: "2026-12-02",
};
const salary = { ...expense, id: "salary", direction: "income", description: "Salário" };
const receipt = { entry_id: salary.id, applies_on: "2027-01-01" };
const removal = (entry_id, applies_on) => ({ entry_id, applies_on, scope: "month", deleted: true });
const data = (entries, adjustments = [], categories = []) => ({ entries, adjustments, categories });

test("opposite pending amounts remain visible even when the balance difference is zero", () => {
  const original = data([salary, expense]);
  const month = "2027-01";
  const pending = monthClosing(month, original, []);
  assert.deepEqual(pending.pending, { income: 90000, expense: 90000, count: 2 });
  assert.equal(pending.difference, 0);
  const partial = monthClosing(month, original, [receipt]);
  assert.equal(partial.confirmed, 90000);
  assert.equal(partial.balance, 0);
  assert.equal(partial.difference, -90000);
  const complete = monthClosing(month, original, [receipt, { ...receipt, entry_id: expense.id }]);
  assert.equal(complete.pending.count, 0);
  assert.equal(monthClosing("2026-12", original, [receipt]).pending.count, 2);
  assert.deepEqual(monthClosing(month, original, []), pending);
});

test("corrections reconcile with the same filtered statement and preserve the previous year", () => {
  const change = { entry_id: expense.id, applies_on: "2027-01-01", scope: "month", deleted: false,
    description: "Aluguel reajustado", amount_cents: 92001, category_id: null, entry_type_id: null };
  const month = "2027-01";
  const current = data([salary, expense], [change]);
  const result = monthClosing(month, current, [receipt]);
  assert.equal(result.balance, -2001);
  assert.equal(result.previous, "2026-12");
  assert.deepEqual(result.changes, [{ key: "sem", name: "Sem categoria", before: 90000, after: 92001, difference: 2001 }]);
  const { occurrences } = monthlySummary(current.entries, month, current.adjustments);
  const confirmed = confirmationSummary(occurrences, [receipt]).confirmed;
  for (const natureza of ["income", "expense"]) {
    const url = new URL(statementHref(month, { conferencia: "pendente", natureza }), "https://example.invalid");
    const filters = statementFilters(Object.fromEntries(url.searchParams), [], []);
    const pending = filterOccurrences(occurrences, filters, confirmed);
    assert.equal(pending.reduce((sum, item) => sum + item.amount_cents, 0), result.pending[natureza]);
  }
  assert.equal(monthClosing(month, data(current.entries, [removal(expense.id, "2027-01-01")]), [receipt]).changes[0].after, 0);
});

test("ranks real categories before grouping, including new and discontinued expenses but excluding income", () => {
  const categories = ["A", "B", "C", "D", "E", "F", "G"].map(name => ({ name, id: name, color: "#123456" }));
  const rent = categories.map(({ id }, index) => ({ ...expense, id, category_id: id, amount_cents: 1000 - index }));
  const increase = id => ({ entry_id: id, applies_on: "2027-01-01", scope: "month", deleted: false,
    description: id, amount_cents: 1111, category_id: id, entry_type_id: null });
  const extra = { ...expense, id: "extra", category_id: "F", schedule: "once", starts_on: "2027-01-01", amount_cents: 8000 };
  const rows = [...rent, extra, { ...salary, starts_on: "2027-01-01", category_id: "G" }];
  const changes = [removal("G", "2027-01-01"), ...["A", "B", "C", "D"].map(increase)];
  const report = monthClosing("2027-01", data(rows, changes, categories), []);
  assert.deepEqual(report.changes.map(item => item.key), ["F", "G", "D", "C", "B"]);
  assert.equal(report.changes[1].difference, -994);
  const added = monthClosing("2027-01", data([extra, salary], [], categories), []);
  assert.equal(added.changes[0].before, 0);
  assert.equal(added.changes[0].difference, 8000);
});

test("next month respects the installment remainder, recurring exceptions and year boundary", () => {
  const purchase = { ...expense, id: "camera", schedule: "installments", starts_on: "2026-11-01",
    installment_count: 3, amount_cents: 10000 };
  const rows = [purchase, expense, salary, { ...expense, schedule: "once", starts_on: "2027-01-01", id: "one" }];
  const summary = monthClosing("2026-12", data(rows, [removal(expense.id, "2027-01-01")]), []);
  assert.equal(summary.commitments.month, "2027-01");
  assert.equal(summary.commitments.total, 3334);
  assert.deepEqual(summary.commitments.items.map(item => [item.id, item.installment]), [["camera", 3]]);
  assert.deepEqual(closingPeriod("2026-12"), { from: "2026-11", to: "2027-01" });
});

test("empty periods and calendar boundaries never query an invalid month", () => {
  assert.deepEqual(closingPeriod("1900-01"), { from: "1900-01", to: "1900-02" });
  assert.deepEqual(closingPeriod("9999-12"), { from: "9999-11", to: "9999-12" });
  assert.equal(monthClosing("1900-01", data([]), []).previous, null);
  const empty = monthClosing("9999-12", data([]), []);
  assert.equal(empty.commitments, null);
  assert.deepEqual([empty.count, empty.pending.count, empty.balance, empty.confirmed], [0, 0, 0, 0]);
  assert.deepEqual(empty.changes, []);
});
