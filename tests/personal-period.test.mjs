import assert from "node:assert/strict";
import test from "node:test";
import { adjacentMonth, monthlySummary, occurrenceInMonth, selectedMonth } from "../lib/personal/period.ts";
import { categoryInput, categorySupports, entryAmount, entryInput } from "../lib/personal/model.ts";
import { filterOccurrences, statementFilters, statementHistory, statementHistoryYears, statementHref } from "../lib/personal/statement.ts";

function entry(id, properties) {
  return {
    id, description: id, direction: "expense", amount_cents: 10000,
    starts_on: "2026-01-01", ends_on: null, created_at: "2026-01-21T12:00:00Z", schedule: "once", installment_count: null,
    category_id: null, entry_type_id: null, ...properties,
  };
}

test("totals the selected month's single entries, recurring entries and installments", () => {
  const entries = [
    entry("receita-única", { direction: "income", created_at: "2026-01-25T12:00:00Z" }),
    entry("receita-recorrente", { direction: "income", amount_cents: 2500, schedule: "monthly" }),
    entry("despesa-única", { amount_cents: 4000 }),
    entry("despesa-recorrente", { amount_cents: 3000, schedule: "monthly" }),
    entry("parcelado", { amount_cents: 10000, schedule: "installments", installment_count: 2 }),
    entry("futuro", { direction: "income", starts_on: "2026-05-01" }),
  ];
  const january = monthlySummary(entries, "2026-01");
  assert.deepEqual([january.income, january.expense, january.balance], [12500, 12000, 500]);
  assert.equal(january.occurrences[0].id, "receita-única");
  assert.equal(january.occurrences.length, 5);
  const february = monthlySummary(entries, "2026-02");
  assert.deepEqual([february.income, february.expense, february.balance], [2500, 8000, -5500]);
  assert.equal(february.occurrences.find(({ id }) => id === "parcelado").installment, 2);
  const march = monthlySummary(entries, "2026-03");
  assert.deepEqual([march.income, march.expense, march.balance], [2500, 3000, -500]);
  assert.equal(march.occurrences.some(({ id }) => id === "parcelado"), false);
  assert.deepEqual(monthlySummary(entries, "2025-12"), { income: 0, expense: 0, balance: 0, occurrences: [] });
});

test("projects recurring entries by month independently of month length", () => {
  const recurring = entry("recorrente", { starts_on: "2024-01-01", schedule: "monthly" });
  assert.equal(occurrenceInMonth(recurring, "2023-12"), null);
  for (const period of ["2024-02", "2024-03", "2025-02"]) {
    assert.equal(occurrenceInMonth(recurring, period).id, recurring.id);
  }
});

test("ends an expense recurrence after its confirmed month, including when it ends in the first month", () => {
  const recurring = entry("Aluguel", { starts_on: "2026-03-01", amount_cents: 150000, schedule: "monthly" });
  assert.equal(monthlySummary([recurring], "2026-02").expense, 0);
  assert.equal(monthlySummary([recurring], "2028-07").expense, 150000);
  const ended = { ...recurring, ends_on: "2026-05-01" };
  for (const month of ["2026-03", "2026-04", "2026-05"]) {
    const { occurrences, expense } = monthlySummary([ended], month);
    assert.equal(occurrences.length, 1);
    assert.equal(expense, 150000);
  }
  assert.equal(monthlySummary([ended], "2026-06").expense, 0);
  assert.equal(occurrenceInMonth({ ...ended, ends_on: ended.starts_on }, "2026-04"), null);
});

test("credits a unique income once and projects recurring income until its inclusive end month", () => {
  const salary = entry("Salário", { direction: "income", amount_cents: 250000, starts_on: "2026-12-01", schedule: "monthly" });
  const bonus = entry("Bônus", { direction: "income", amount_cents: 50000, starts_on: "2027-01-01" });
  const incomeByMonth = (salaryRule) => ["2026-11", "2026-12", "2027-01", "2027-02", "2027-03"]
    .map((month) => monthlySummary([salaryRule, bonus], month));

  assert.deepEqual(incomeByMonth(salary).map(({ income }) => income), [0, 250000, 300000, 250000, 250000]);
  const ended = incomeByMonth({ ...salary, ends_on: "2027-01-01" });
  assert.deepEqual(ended.map(({ balance }) => balance), [0, 250000, 300000, 0, 0]);
  assert.deepEqual(ended.map(({ occurrences }) => occurrences.length), [0, 1, 2, 0, 0]);
});

test("projects consecutive installments across years, allocating the rounding difference only to the last", () => {
  for (const [total, cents] of [[120000, [30000, 30000, 30000, 30000]], [120003, [30000, 30000, 30000, 30003]]]) {
    const purchase = entry("Compra", { starts_on: "2026-11-01", schedule: "installments", amount_cents: total, installment_count: 4 });
    const months = ["2026-10", "2026-11", "2026-12", "2027-01", "2027-02", "2027-03"];
    const results = months.map((month) => monthlySummary([purchase], month));
    assert.deepEqual(results.map(({ expense }) => expense), [0, ...cents, 0]);
    assert.deepEqual(results.flatMap(({ occurrences }) => occurrences.map(({ installment }) => installment)), [1, 2, 3, 4]);
    assert.equal(results.reduce((sum, { balance }) => sum + balance, 0), -total);
  }
});

test("applies recurring edits by month and from a month forward without creating duplicate occurrences", () => {
  const recurring = entry("Aluguel", { schedule: "monthly", starts_on: "2026-11-01", ends_on: "2027-04-01" });
  const adjustments = [
    { entry_id: recurring.id, applies_on: "2027-02-01", scope: "forward", deleted: false, description: "Novo reajuste", amount_cents: 18000 },
    { entry_id: recurring.id, applies_on: "2026-12-01", scope: "forward", deleted: false, description: "Reajuste", amount_cents: 15000 },
    { entry_id: recurring.id, applies_on: "2026-12-01", scope: "month", deleted: false, description: "Dezembro", amount_cents: 12000 },
    { entry_id: recurring.id, applies_on: "2027-03-01", scope: "month", deleted: true },
    { entry_id: "outra série", applies_on: "2027-04-01", scope: "month", deleted: true },
  ];
  const months = ["2026-10", "2026-11", "2026-12", "2027-01", "2027-02", "2027-03", "2027-04", "2027-05"];
  const results = months.map((month) => monthlySummary([recurring], month, adjustments));
  assert.deepEqual(results.map(({ expense }) => expense), [0, 10000, 12000, 15000, 18000, 0, 18000, 0]);
  assert.deepEqual(results.map(({ occurrences }) => occurrences.length), [0, 1, 1, 1, 1, 0, 1, 0]);
  assert.equal(results[2].occurrences[0].id, recurring.id);
  assert.equal(results[2].occurrences[0].description, "Dezembro");
});

test("applies individual installment edits and exclusions without changing the remaining amounts or positions", () => {
  const purchase = entry("Compra", { amount_cents: 120003, schedule: "installments", installment_count: 4, starts_on: "2026-11-01" });
  const adjustments = [
    { entry_id: purchase.id, applies_on: "2026-12-01", scope: "month", deleted: false, description: "Parcela especial", amount_cents: 31000 },
    { entry_id: purchase.id, applies_on: "2027-01-01", scope: "month", deleted: true },
  ];
  const months = ["2026-11", "2026-12", "2027-01", "2027-02", "2027-03"];
  const results = months.map((month) => monthlySummary([purchase], month, adjustments));
  assert.deepEqual(results.map(({ expense }) => expense), [30000, 31000, 0, 30003, 0]);
  assert.deepEqual(results.map(({ occurrences }) => occurrences[0]?.installment), [1, 2, undefined, 4, undefined]);
  assert.deepEqual(months.map((month) => monthlySummary([{ ...purchase, ends_on: "2026-12-01" }], month, adjustments).expense), [30000, 31000, 0, 0, 0]);
  const recalculated = { ...purchase, amount_cents: 150002, installment_count: 5 };
  assert.deepEqual(months.map((month) => monthlySummary([recalculated], month, adjustments.slice(1)).expense), [30000, 30000, 0, 30000, 30002]);
});

test("validates and normalizes positive Brazilian amounts", () => {
  for (const [input, cents] of [["1234,56", 123456], ["1.234,56", 123456], ["12.5", 1250], ["10", 1000], ["0,01", 1]]) {
    assert.equal(entryAmount.parse(input), cents);
  }
  for (const input of ["", "0", "0,00", "-10,00", "1,234", "1.2,30", "10abc", "10000000,01"]) {
    assert.equal(entryAmount.safeParse(input).success, false);
  }
});

test("validates category appearance and matches each permitted nature", () => {
  const category = { id: "category", name: "Casa", active: true, usage_scope: "both", color: "#366591", icon: "home" };
  assert.equal(categoryInput.parse(category).icon, "home");
  assert.equal(categorySupports(category, "income"), true);
  assert.equal(categorySupports(category, "expense"), true);
  assert.equal(categorySupports({ ...category, usage_scope: "income" }, "expense"), false);
  assert.equal(categoryInput.safeParse({ ...category, usage_scope: "transfer" }).success, false);
  assert.equal(categoryInput.safeParse({ ...category, color: "red" }).success, false);
  assert.equal(categoryInput.safeParse({ ...category, icon: "<path>" }).success, false);
});

test("stores a month only and requires the necessary fields for each nature", () => {
  const base = { description: "Compra", direction: "expense", amount: "1.234,56", competence: "2027-03",
    schedule: "once", category_id: "", entry_type_id: "" };
  const validated = entryInput.parse(base);
  assert.equal(validated.starts_on, "2027-03-01");
  assert.equal(validated.installment_count, null);
  assert.equal(entryInput.safeParse({ ...base, competence: "2027-03-17" }).success, false);
  assert.equal(entryInput.safeParse({ ...base, description: " " }).success, false);
  assert.equal(entryInput.safeParse({ ...base, direction: "" }).success, false);
  assert.equal(entryInput.safeParse({ ...base, schedule: "installments" }).success, false);
  assert.equal(entryInput.safeParse({ ...base, direction: "income", schedule: "installments", installment_count: "4" }).success, false);
  assert.equal(entryInput.parse({ ...base, schedule: "installments", installment_count: "4" }).installment_count, 4);
  for (const installment_count of ["0", "1", "2.5", "2e1", "9007199254740993"]) {
    assert.equal(entryInput.safeParse({ ...base, schedule: "installments", installment_count }).success, false);
  }
  assert.equal(entryInput.safeParse({ ...base, amount: "0,01", schedule: "installments", installment_count: "2" }).success, false);
  assert.equal(entryInput.safeParse({ ...base, competence: "9999-11", schedule: "installments", installment_count: "3" }).success, false);
  assert.equal(entryInput.safeParse({ ...base, schedule: "installments", installment_count: "121" }).success, true);
  assert.equal(entryInput.safeParse({ ...base, direction: "income", schedule: "monthly" }).success, true);
});

test("navigates through year boundaries and defaults invalid selections to the current month", () => {
  assert.equal(adjacentMonth("2026-01", -1), "2025-12");
  assert.equal(adjacentMonth("2026-12", 1), "2027-01");
  assert.equal(adjacentMonth("1900-01", -1), null);
  assert.equal(adjacentMonth("9999-12", 1), null);
  assert.equal(selectedMonth(undefined, "2026-12-20"), "2026-12");
  assert.equal(selectedMonth("2026-13", "2026-12-20"), "2026-12");
  assert.equal(selectedMonth(["2027-01", "2027-02"], "2026-12-20"), "2026-12");
  assert.equal(selectedMonth("2027-01", "2026-12-20"), "2027-01");
});

test("combines the statement filters on the effective occurrence and keeps the period in links", () => {
  const categories = [{ id: "moradia", name: "Moradia" }];
  const types = [{ id: "servico", name: "Serviço" }];
  const records = [
    entry("conta", { description: "Valor anterior", schedule: "monthly" }),
    entry("outra", { description: "Água da casa", schedule: "once", category_id: "moradia", entry_type_id: "servico" }),
    entry("avulso", { description: "Água avulsa" }),
  ];
  const adjustment = {
    entry_id: "conta", applies_on: "2026-02-01", scope: "month", deleted: false,
    description: "Água da casa", amount_cents: 3200, category_id: "moradia", entry_type_id: "servico",
  };
  records[1].starts_on = "2026-02-01";
  records[2].starts_on = "2026-02-01";
  const { occurrences } = monthlySummary(records, "2026-02", [adjustment]);
  const query = { natureza: "expense", modalidade: "monthly", categoria: "moradia", tipo: "servico", descricao: "  AGUA  " };
  const filters = statementFilters(query, categories, types);
  assert.deepEqual(filterOccurrences(occurrences, filters).map(({ id, competence, amount_cents }) => [id, competence, amount_cents]), [["conta", "2026-02", 3200]]);
  for (const [field, value] of [["natureza", "income"], ["modalidade", "installments"], ["categoria", "sem"], ["tipo", "sem"], ["descricao", "gás"]]) {
    assert.equal(filterOccurrences(occurrences, statementFilters({ ...query, [field]: value }, categories, types)).length, 0);
  }
  assert.deepEqual(filterOccurrences(occurrences, statementFilters({ categoria: "sem", tipo: "sem" }, categories, types)).map(({ id }) => id), ["avulso"]);
  const invalid = statementFilters({ natureza: ["expense", "income"], modalidade: "inválido", categoria: "alheia", descricao: ["busca"] }, categories, types);
  assert.equal(Object.values(invalid).some(Boolean), false);
  const params = new URL(statementHref("2026-03", filters, 2026), "https://example.invalid").searchParams;
  assert.equal(params.get("mes"), "2026-03");
  assert.equal(params.get("descricao"), "AGUA");
  assert.equal(params.get("ano"), "2026");
});

test("shows actual history and finite future activity by year without expanding open-ended recurrences", () => {
  const entries = [
    entry("passado", { starts_on: "2024-08-01" }),
    entry("recorrente", { schedule: "monthly", starts_on: "2026-10-01" }),
    entry("início futuro", { schedule: "monthly", starts_on: "2027-01-01" }),
    entry("encerrada", { schedule: "monthly", starts_on: "2026-11-01", ends_on: "2027-02-01" }),
    entry("parcelada", { schedule: "installments", starts_on: "2026-12-01", installment_count: 3 }),
    entry("agendada", { starts_on: "2027-03-01" }),
  ];
  const today = "2026-11-18";
  assert.deepEqual(statementHistoryYears(entries, today, "2029"), { year: 2027, first: 2024, latest: 2027 });
  assert.deepEqual(statementHistoryYears(entries, today, "2020"), { year: 2024, first: 2024, latest: 2027 });
  assert.equal(statementHistoryYears(entries, today, ["2027"]).year, 2026);
  const previous = statementHistory(entries, [], 2026, today);
  assert.deepEqual(previous.filter(({ id }) => id === "recorrente").map(({ competence }) => competence), ["2026-11", "2026-10"]);
  const future = statementHistory(entries, [], 2027, today);
  assert.deepEqual(future.filter(({ id }) => id === "parcelada").map(({ installment }) => installment), [3, 2]);
  assert.deepEqual(future.filter(({ id }) => id === "início futuro").map(({ competence }) => competence), ["2027-01"]);
  assert.deepEqual(future.filter(({ id }) => id === "encerrada").map(({ competence }) => competence), ["2027-02", "2027-01"]);
  assert.equal(future[0].id, "agendada");
});
