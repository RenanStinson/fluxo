import assert from "node:assert/strict";
import { test } from "node:test";
import { goalInput, movementInput, reserveProgress } from "../lib/personal/reserves.ts";

const owner = "ba000000-0000-4000-8000-000000000001";
const id = "ba000000-0000-4000-8000-000000000002";
const goal = "ba000000-0000-4000-8000-000000000003";
const record = { owner, id, goal, kind: "deposit", amount: "1.234,56", month: "2024-02" };

test("meta pessoal e aporte validam reais, identificadores e competência", () => {
  const target = { name: "  Viagem  ", owner, id, mode: "create", target: "5.500,60" };
  const parsed = goalInput.parse(target);
  assert.equal(parsed.name, "Viagem");
  assert.equal(parsed.target, 550060);
  assert.equal(movementInput.parse(record).amount, 123456);
  assert.equal(movementInput.parse({ ...record, amount: "0,01", kind: "withdraw" }).amount, 1);
  for (const invalid of ["0", "-0,01", "2,003", "", "10.000.000,01", "NaN"]) {
    assert.equal(goalInput.safeParse({ ...target, target: invalid }).success, false);
    assert.equal(movementInput.safeParse({ ...record, amount: invalid }).success, false);
  }
  for (const invalid of [{ month: "9999-12" }, { month: "2024-02-01" }, { month: "2024-13" },
    { kind: "income" }, { owner: "" }, { id: "replay" }, { goal: null }]) {
    assert.equal(movementInput.safeParse({ ...record, ...invalid }).success, false);
  }
  assert.equal(goalInput.safeParse({ ...target, name: "   " }).success, false);
});

test("a reserva acumula por competência e mantém o valor real além da meta", () => {
  const movements = [["2024-03", -1], ["2024-01", 6001], ["2023-12", 3999], ["2024-03", 2000]]
    .map(([month, change_cents], index) => ({ id: String(index), goal_id: goal, month: month + "-01", change_cents }));
  const at = (month, target = 10000) => reserveProgress(target, movements, month);
  assert.equal(at("2023-11").saved, 0);
  assert.equal(at("2023-12").percent, 39);
  assert.equal(at("2023-12").remaining, 6001);
  assert.equal(at("2024-01").percent, 100);
  assert.equal(at("2024-02").records.length, 0);
  assert.equal(at("2024-02").saved, 10000);
  assert.equal(at("2024-03").saved, 11999);
  assert.equal(at("2024-03").withdrawals, 1);
  assert.equal(at("2024-03").deposits, 2000);
  assert.equal(at("2024-03").percent, 100);
  assert.equal(at("2024-03").remaining, 0);
  assert.equal(at("2024-03", 12000).remaining, 1);
  assert.equal(at("2024-03", 12000).percent, 99);
});

test("retirar e corrigir aportes recalcula os meses seguintes sem perder centavos", () => {
  const initial = { month: "2024-01-01", change_cents: 10000 };
  const withdrawal = { month: "2024-02-01", change_cents: -201 };
  const correction = { month: "2024-01-01", change_cents: 145 };
  const revised = [initial, withdrawal, correction];
  assert.equal(reserveProgress(10000, revised, "2024-01").saved, 10145);
  assert.equal(reserveProgress(10000, revised, "2024-02").remaining, 56);
  assert.equal(reserveProgress(10000, [initial, withdrawal], "2024-03").remaining, 201);
  assert.equal(reserveProgress(10000, [initial], "2024-03").remaining, 0);
});
