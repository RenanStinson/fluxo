import assert from "node:assert/strict";
import test from "node:test";
import { entryInput } from "../lib/personal/model.ts";
import { monthAtOffset, monthlySummary } from "../lib/personal/period.ts";

// Matriz de comportamento dos lançamentos (seção 16 da especificação).
const columns = [
  { name: "Despesa única", direction: "expense", schedule: "once",
    rules: { installments: false, repeats: false, indefinite: false, sign: -1 } },
  { name: "Despesa recorrente", direction: "expense", schedule: "monthly",
    rules: { installments: false, repeats: true, indefinite: true, sign: -1 } },
  { name: "Despesa parcelada", direction: "expense", schedule: "installments",
    rules: { installments: true, repeats: true, indefinite: false, sign: -1 } },
  { name: "Receita única", direction: "income", schedule: "once",
    rules: { installments: false, repeats: false, indefinite: false, sign: 1 } },
  { name: "Receita recorrente", direction: "income", schedule: "monthly",
    rules: { installments: false, repeats: true, indefinite: true, sign: 1 } },
];

const type = "11111111-1111-4111-8111-111111111111";
const category = "22222222-2222-4222-8222-222222222222";

function form(column, changes = {}) {
  return {
    direction: column.direction, schedule: column.schedule, description: "Lançamento", amount: "1.200,00",
    competence: "2026-11", entry_type_id: type, category_id: category,
    ...(column.rules.installments ? { installment_count: "4" } : {}), ...changes,
  };
}

function saved(column) {
  const data = entryInput.parse(form(column));
  return { ...data, id: column.name, created_at: "2026-11-02T12:00:00Z", ends_on: null };
}

for (const column of columns) {
  test(`${column.name}: valor, descrição, tipo, categoria e mês/ano`, () => {
    const data = entryInput.parse(form(column));
    assert.equal(data.amount_cents, 120000);
    assert.equal(data.description, "Lançamento");
    assert.equal(data.entry_type_id, type);
    assert.equal(data.category_id, category);
    assert.equal(data.starts_on, "2026-11-01");
    for (const missing of ["amount", "description", "competence"]) {
      assert.equal(entryInput.safeParse(form(column, { [missing]: "" })).success, false, `${missing} é obrigatório`);
    }
    const unclassified = entryInput.parse(form(column, { entry_type_id: "", category_id: "" }));
    assert.equal(unclassified.entry_type_id, null, "tipo pode ficar em branco");
    assert.equal(unclassified.category_id, null, "categoria pode ficar em branco");
  });

  test(`${column.name}: sem dia e sem último mês obrigatório`, () => {
    assert.equal(entryInput.safeParse(form(column, { competence: "2026-11-15" })).success, false, "dia é rejeitado");
    const data = entryInput.parse(form(column));
    assert.ok(!("ends_on" in data), "o cadastro não pede o último mês");
  });

  test(`${column.name}: quantidade de parcelas ${column.rules.installments ? "exigida" : "não se aplica"}`, () => {
    if (column.rules.installments) {
      assert.equal(entryInput.parse(form(column)).installment_count, 4);
      assert.equal(entryInput.safeParse(form(column, { installment_count: "" })).success, false);
    } else {
      assert.equal(entryInput.parse(form(column, { installment_count: "4" })).installment_count, null);
    }
  });

  test(`${column.name}: repetição, duração e efeito no saldo`, () => {
    const entry = saved(column);
    const active = Array.from({ length: 120 }, (_, index) => monthAtOffset("2026-11", index))
      .filter((month) => monthlySummary([entry], month).occurrences.length === 1);
    const expectedMonths = !column.rules.repeats ? 1 : column.rules.indefinite ? 120 : 4;
    assert.equal(active.length, expectedMonths);
    assert.equal(active[0], "2026-11");
    assert.equal(monthlySummary([entry], "2026-10").occurrences.length, 0, "nada antes do início");

    const { balance, income, expense } = monthlySummary([entry], "2026-11");
    const cents = column.rules.installments ? 30000 : 120000;
    assert.equal(balance, column.rules.sign * cents);
    assert.equal(column.rules.sign > 0 ? income : expense, cents);
  });
}

test("Receita parcelada não existe na matriz e é rejeitada", () => {
  const income = { ...columns[3], schedule: "installments", rules: { ...columns[3].rules, installments: true } };
  assert.equal(entryInput.safeParse(form(income)).success, false);
});
