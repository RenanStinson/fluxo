import assert from "node:assert/strict";
import test from "node:test";
import { monthlySummary } from "../lib/personal/period.ts";
import { filterOccurrences, statementFilters, statementHistory } from "../lib/personal/statement.ts";
import { statementBalance, statementCsv } from "../lib/personal/statement-csv.ts";

const purchase = {
  id: "private-id", description: "Câmera", direction: "expense", amount_cents: 10000,
  schedule: "installments", installment_count: 3, starts_on: "2026-12-01", ends_on: null,
  category_id: null, entry_type_id: null, created_at: "2026-12-01T12:00:00Z",
};

test("reconciles monthly totals after a recurring adjustment, skipped installment and expected income", () => {
  const entries = [
    purchase,
    { ...purchase, id: "rent", description: "Aluguel", schedule: "monthly", installment_count: null },
    { ...purchase, id: "bonus", description: "Bônus", schedule: "once", installment_count: null,
      direction: "income", starts_on: "2027-01-01", amount_cents: 20100 },
  ];
  const changes = [
    { entry_id: "private-id", applies_on: "2027-01-01", scope: "month", deleted: true },
    { entry_id: "rent", applies_on: "2027-01-01", scope: "month", deleted: false,
      description: "Aluguel ajustado", amount_cents: 20101, category_id: null, entry_type_id: null },
  ];
  const dashboard = monthlySummary(entries, "2027-01", changes);
  const rows = filterOccurrences(dashboard.occurrences, statementFilters({}, [], []));
  const csv = statementCsv(rows, [], []);
  assert.deepEqual([...Buffer.from(csv).subarray(0, 3)], [239, 187, 191]);
  assert.match(csv, /^\uFEFFCompetência;Descrição;/);
  assert.doesNotMatch(csv, /private-id|Câmera/);
  const lines = csv.split("\r\n").slice(1, -1);
  assert.equal(lines.length, 2);
  const cents = lines.map(line => Number(line.split(";").at(-1).replace(",", "")));
  assert.deepEqual(cents, [20100, -20101]);
  assert.equal(statementBalance(rows), dashboard.balance);
  assert.equal(cents.reduce((sum, amount) => sum + amount, 0), -1);
  assert.equal(dashboard.balance, -1);
});

test("exports filtered history in statement order with the exact remainder on the final installment", () => {
  const history = statementHistory([purchase], [], 2027, "2027-02-01");
  const filters = statementFilters({ natureza: "expense", categoria: "sem", tipo: "sem",
    modalidade: "installments", descricao: "camera" }, [], []);
  const rows = filterOccurrences(history, filters);
  assert.deepEqual(statementCsv(rows, [], []).split("\r\n").slice(1), [
    '2027-02;"Câmera";Despesa;"Sem categoria";"Sem tipo";Parcelamento;3;3;BRL;-33,34',
    '2027-01;"Câmera";Despesa;"Sem categoria";"Sem tipo";Parcelamento;2;3;BRL;-33,33',
    "",
  ]);
  assert.equal(statementBalance(rows), -6667);
  assert.equal(statementCsv([], [], []).split("\r\n").length, 2);
});

test("escapes quoted cells and protects descriptions, categories and types from formula execution", () => {
  const row = { ...monthlySummary([purchase], "2026-12").occurrences[0], category_id: "c", entry_type_id: "t" };
  for (const marker of ["=", "+", "-", "@", "\t", "\r", "\n", "  \u200b＝"]) {
    const csv = statementCsv([{ ...row, description: marker + 'A;"B"\r\nC' }],
      [{ id: "c", name: "@Categoria" }], [{ id: "t", name: "+Tipo" }]);
    assert.ok(csv.includes(';"\'' + marker + 'A;""B""\r\nC";Despesa;"\'@Categoria";"\'+Tipo";'));
  }
});
