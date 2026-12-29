import assert from "node:assert/strict";
import test from "node:test";
import { confirmationInput } from "../lib/personal/model.ts";
import { monthlySummary } from "../lib/personal/period.ts";
import { confirmationSummary, filterOccurrences, statementFilters, statementHistory, statementHref } from "../lib/personal/statement.ts";
import { statementBalance, statementCsv } from "../lib/personal/statement-csv.ts";

const salary = {
  id: "salary", description: "Salário", direction: "income", amount_cents: 400000,
  starts_on: "2026-12-01", ends_on: null, created_at: "2026-12-01T12:00:00Z", schedule: "monthly",
  category_id: null, entry_type_id: null, installment_count: null,
};
const camera = { ...salary, id: "camera", description: "Câmera", amount_cents: 10000, direction: "expense",
  schedule: "installments", installment_count: 3 };
const entries = [salary, camera];
const receipt = { entry_id: salary.id, applies_on: "2027-01-01" };
const payment = { entry_id: camera.id, applies_on: "2027-02-01" };

test("old entries start pending and a payment is specific to the installment and month", () => {
  const original = monthlySummary(entries, "2027-02");
  const pending = confirmationSummary(original.occurrences, []);
  assert.equal(pending.pending, 2);
  assert.equal(pending.balance, 0);
  const paid = confirmationSummary(original.occurrences, [receipt, payment]);
  assert.equal(paid.pending, 1);
  assert.equal(paid.expense, 3334);
  assert.equal(paid.balance, -3334);
  assert.equal(original.balance, 396666);
  assert.equal(confirmationSummary(monthlySummary(entries, "2026-12").occurrences, [payment]).expense, 0);
  assert.equal(confirmationSummary(original.occurrences, []).balance, 0);
});

test("counts the current adjusted amount once and ignores removed months", () => {
  const adjustment = { ...receipt, scope: "month", deleted: false, description: "Salário corrigido",
    amount_cents: 399099, category_id: null, entry_type_id: null };
  const history = statementHistory(entries, [adjustment], 2027, "2027-02-15");
  const summary = confirmationSummary(history, [receipt, receipt, payment]);
  assert.equal(summary.income, 399099);
  assert.equal(summary.balance, 395765);
  const deleted = monthlySummary(entries, "2027-01", [{ ...adjustment, deleted: true }]);
  assert.equal(confirmationSummary(deleted.occurrences, [receipt]).balance, 0);
  const confirmed = filterOccurrences(history, statementFilters({ conferencia: "confirmado" }, [], []), summary.confirmed);
  assert.equal(statementBalance(confirmed), summary.balance);
  const filters = statementFilters({ conferencia: "pendente", descricao: "camera", natureza: "expense" }, [], []);
  const pending = filterOccurrences(history, filters, summary.confirmed);
  assert.deepEqual(pending.map(item => item.competence), ["2027-01"]);
  const csv = statementCsv(pending, [], []);
  assert.match(csv, /2027-01;"Câmera"/);
  assert.doesNotMatch(csv, /2027-02|Salário/);
  assert.match(statementHref("2026-12", filters, 2027), /ano=2027&conferencia=pendente/);
  assert.equal(statementFilters({ conferencia: ["pendente"] }, [], []).conferencia, "");
});

test("confirmation requests require explicit state, account, entry and a valid financial month", () => {
  const input = { owner: "ee000000-0000-4000-8000-000000000001", entry: "ee000000-0000-4000-8000-000000000002",
    month: "2027-01", confirmed: false };
  assert.equal(confirmationInput.safeParse(input).success, true);
  for (const change of [{ month: "2027-13" }, { month: "2027-01-01" }, { confirmed: "false" }, { owner: "" }, { entry: null }]) {
    assert.equal(confirmationInput.safeParse({ ...input, ...change }).success, false);
  }
});
