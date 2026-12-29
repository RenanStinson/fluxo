import assert from "node:assert/strict";
import test from "node:test";
import { mapCsv, maxBytes, readCsv, csvRow } from "../lib/personal/csv-input.ts";
import { defaultChoice, reviewTotals, reviewCsv, batchContent } from "../lib/personal/csv-review.ts";
import { statementCsv } from "../lib/personal/statement-csv.ts";
import { monthlySummary } from "../lib/personal/period.ts";

const base = "Data;Descrição;Valor\r\n";
const rent = { id: "rent", description: "Aluguel", direction: "expense", amount_cents: 105199,
  starts_on: "2026-11-01", ends_on: null, created_at: "2026-11-12", schedule: "monthly",
  category_id: null, entry_type_id: null, installment_count: null };
const camera = { ...rent, id: "camera", description: "Câmera", schedule: "installments", amount_cents: 10000, installment_count: 3 };
const adjustments = [{ entry_id: "rent", applies_on: "2026-12-01", scope: "month", deleted: false,
  description: "Aluguel reajustado", amount_cents: 111111, category_id: null, entry_type_id: null }];
const december = monthlySummary([rent, camera], "2026-12", adjustments);
const january = monthlySummary([rent, camera], "2027-01");
const statement = [...december.occurrences, ...january.occurrences];

function mapped(source, overrides = {}) {
  const table = readCsv(source);
  return mapCsv(table, { ...table.mapping, ...overrides });
}

test("CSV exported by Fluxo reads back in cents and links to real adjusted occurrences", () => {
  const result = mapped(statementCsv(statement, [], []));
  assert.deepEqual(result.errors, []);
  assert.deepEqual(result.rows.map(row => row.cents), statement.map(item => item.amount_cents));
  const review = reviewCsv(result.rows, statement, new Set());
  assert.deepEqual(review.map(defaultChoice), statement.map(() => "skip"));
  const totals = reviewTotals(review, statement.map(item => item.id));
  assert.equal(totals.balance, december.balance + january.balance);
  assert.equal(totals.newBalance, 0);
  assert.equal(totals.linked, 4);
  assert.ok(review.some(r => r.matches.some(m => m.installment === 3) && r.cents === 3334));
});

test("preserves quoted delimiters, escaped quotes, newlines, dates, signs and exact totals", () => {
  const csv = '\uFEFFData;Descrição;Valor;Conta\r\n29/02/2024;"Café; ""sul""";-1.200,09;ignorar\r\n2024-02-28;"Bônus\r\nde fevereiro";R$ 2.051,8;privado\r\n';
  const { rows, errors } = mapped(csv);
  assert.deepEqual(errors, []);
  assert.equal(rows[0].date, "2024-02-29");
  assert.equal(rows[0].description, 'Café; "sul"');
  assert.match(rows[1].description, /Bônus\s+de fevereiro/);
  const summary = reviewTotals(reviewCsv(rows, [], new Set()), ["new", "skip"]);
  assert.deepEqual([summary.income, summary.expense, summary.balance, summary.newBalance], [205180,120009,85171,-120009]);
  assert.ok(!batchContent(rows).includes("privado"));
  assert.deepEqual(mapped("Hist,Entrada,Mov\nTeste,2026-10,\"-1,200.38\"", {
    date: 1, description: 0, amount: 2, decimal: ".",
  }).rows[0].cents, 120038);
  assert.equal(mapped("Data\tHistórico\tNatureza\tValor\n02/2027\tLuz\tDÉBITO\t30,04").rows[0].direction, "expense");
});

test("errors block the full batch and the server independently validates normalized rows", () => {
  const valid = "2026-12;Padaria;-0,05";
  for (const line of ["31/02/2026;Teste;-1", "2026-13;Teste;1", "2027-01; ;2", "2027-01;X;=1+2",
    "2027-01;X;0", "2027-01;X;4,881", "2027-01;X;10.000.000,01", "2027-01;X;-12.12"]) {
    const result = mapped(base + valid + "\n" + line);
    assert.equal(result.rows.length, 0);
    assert.match(result.errors[0], /2:/);
  }
  for (const columns of ["Receita;-12;BRL", "Despesa;+7;BRL", "Compra;8;BRL", "Despesa;-7;USD"]) {
    assert.ok(mapped("Data;Descrição;Natureza;Valor;Moeda\n2026-12;X;" + columns).errors.length);
  }
  assert.ok(mapped(base + valid, { amount: 0 }).errors.length);
  for (const content of [base, base + "2026-12;x;5;3", base + '2026-12;"aspas;1', base + (valid + "\n").repeat(301),
    "a".repeat(maxBytes + 1), base + "2026-12;\0;12"]) assert.throws(() => readCsv(content));
  const row = mapped(base + valid).rows[0];
  assert.equal(csvRow.safeParse(row).success, true);
  for (const injected of [{ direction: "other" }, { cents: 2.7 }, { cents: -50 }, { date: "2026-02-30" }, { description: "" }]) {
    assert.equal(csvRow.safeParse({ ...row, ...injected }).success, false);
  }
});

test("the same mapped contents survive reordering, case, date format, whitespace and different decisions", () => {
  const a = mapped(base + "20/12/2026;Café;-17,50\n12/2026;Luz;-80").rows;
  const b = mapped(base + "2026-12; Luz ;-80,00\n2026-12-20;CAFÉ;-17,5").rows;
  assert.equal(batchContent(a), batchContent(b));
  assert.notEqual(batchContent(a), batchContent([...b,b[0]]));
  const review = reviewCsv([...a, ...b], [], new Set());
  assert.deepEqual(review.map(defaultChoice), ["new","new","skip","skip"]);
});

test("matching rejects a missing, already linked, deleted or twice-selected occurrence", () => {
  const items = mapped(base + "12/2026;Aluguel;-1111,11\n12/2026;Moradia;-1111,11\n01/2027;Renda;1051,99").rows;
  const review = reviewCsv(items, statement, new Set());
  assert.deepEqual(review.map(defaultChoice), ["skip", "skip", "new"]);
  assert.equal(reviewTotals(review, ["rent", "rent", "new"]), null);
  assert.equal(reviewTotals(review, ["rent", "skip", "camera"]), null);
  assert.equal(reviewTotals(review, ["new"]), null);
  const linked = reviewCsv(items, statement, new Set(["rent:2026-12"]));
  assert.equal(reviewTotals(linked, ["rent","skip","new"]), null);
  const changed = monthlySummary([rent], "2026-12", [{ ...adjustments[0], deleted: true }]);
  assert.equal(reviewCsv(items, changed.occurrences, new Set())[0].matches.length, 0);
});

test("a corrected amount cannot be silently duplicated on reimport, and is never offered as an exact association", () => {
  const corrected = [{ ...january.occurrences.find(e => e.id === "rent"), amount_cents: 200000 }];
  const rows = mapped(base + "2027-01;ALUGUEL;-1.051,99").rows;
  const review = reviewCsv(rows, corrected, new Set());
  assert.equal(review[0].differentAmount, true);
  assert.equal(defaultChoice(review[0]), "skip");
  assert.deepEqual(review[0].matches, []);
  assert.equal(reviewTotals(review, ["rent"]), null);
  assert.equal(reviewTotals(review, ["new"]).newBalance, -105199);
  assert.equal(defaultChoice(reviewCsv(rows, [], new Set())[0]), "new");
});

test("limits expanded matches and file size, accepts exactly 300 records, and rejects 33 columns", () => {
  const { rows } = mapped(base + "2027-01;Aluguel;-10,00\n".repeat(300));
  assert.equal(rows.length, 300);
  const history = Array.from({ length: 14 }, (_, n) => ({ id: "id" + n, competence: "2027-01",
    direction: "expense", amount_cents: 1000, description: "Aluguel" }));
  assert.throws(() => reviewCsv(rows, history, new Set()), RangeError);
  assert.throws(() => readCsv(Array(33).fill("coluna").join(";") + "\n" + Array(33).fill("abc").join(";")));
  assert.throws(() => readCsv("ü".repeat(maxBytes / 2 + 1)));
});

test("reconciles the reference set to the cent, with no change when the review is cancelled", () => {
  const csv = base + "10/12/2026;Aluguel;-1.250,00\n10/12/2026;Salário;2000,55\n11/12/2026;Feira;-20,50\n11/12/2026;Feira;-20,50";
  const existing = { ...rent, amount_cents: 125000 };
  const before = monthlySummary([existing], "2026-12");
  const preview = reviewCsv(mapped(csv).rows, before.occurrences, new Set());
  const choices = preview.map(defaultChoice);
  assert.deepEqual(choices, ["skip", "new", "new", "skip"]);
  assert.equal(before.balance, -125000);
  choices[0] = existing.id;
  const totals = reviewTotals(preview, choices);
  const manual = monthlySummary([existing, { ...existing, id: "salary", direction: "income", amount_cents: 200055, schedule: "once", starts_on:"2026-12-01" },
    { ...existing, id: "fair", amount_cents: 2050, schedule: "once", starts_on:"2026-12-01" }], "2026-12");
  assert.equal(manual.balance, 73005);
  assert.equal(before.balance + totals.newBalance, manual.balance);
  assert.equal(before.occurrences.length + totals.added, manual.occurrences.length);
});
