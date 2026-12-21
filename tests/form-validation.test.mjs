import assert from "node:assert/strict";
import test from "node:test";
import { signInInput, signUpInput } from "../lib/auth/credentials.ts";
import { formInput, reviewFieldsMessage, validateForm } from "../lib/forms.ts";
import { categoryInput, entryInput, entryTypeInput, seriesDetailsInput } from "../lib/personal/model.ts";

function form(values) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.append(key, value);
  return data;
}

test("an empty entry form reports every required field with its own message", () => {
  const result = validateForm(entryInput, formInput(form({})));
  assert.equal(result.success, false);
  assert.equal(result.message, reviewFieldsMessage);
  assert.deepEqual(result.fieldErrors, {
    description: ["Descreva o lançamento."],
    amount: ["Informe um valor maior que R$ 0,00, com até duas casas decimais."],
    category_id: ["Escolha uma opção da lista."],
    entry_type_id: ["Escolha uma opção da lista."],
    direction: ["Escolha Receita ou Despesa."],
    competence: ["Informe o mês."],
    schedule: ["Escolha a modalidade."],
  });
});

test("a valid entry form passes with the same output the server stores", () => {
  const result = validateForm(entryInput, formInput(form({
    description: "  Mercado ", amount: "1.234,56", category_id: "", entry_type_id: "", direction: "expense",
    competence: "2026-12", schedule: "once", id: "ignorado",
  })));
  assert.equal(result.success, true);
  assert.deepEqual(result.data, {
    description: "Mercado", category_id: null, entry_type_id: null, direction: "expense", schedule: "once",
    amount_cents: 123456, starts_on: "2026-12-01", installment_count: null,
  });
});

test("field messages explain what to fix: amount, length, month and installments", () => {
  const base = { description: "Compra", amount: "10,00", category_id: "", entry_type_id: "", direction: "expense",
    competence: "2026-12", schedule: "once" };
  const errors = (values) => validateForm(entryInput, formInput(form({ ...base, ...values }))).fieldErrors;
  assert.deepEqual(errors({ amount: "0,00" }), { amount: ["Informe um valor maior que R$ 0,00, com até duas casas decimais."] });
  assert.deepEqual(errors({ amount: "99.999.999,99" }), { amount: ["O valor máximo é R$ 10.000.000,00."] });
  assert.deepEqual(errors({ description: "x".repeat(121) }), { description: ["Use até 120 caracteres."] });
  assert.deepEqual(errors({ competence: "2026-13" }), {
    competence: ["Informe um mês válido, entre janeiro de 1900 e dezembro de 9999."],
  });
  assert.deepEqual(errors({ schedule: "installments", installment_count: "1" }), {
    installment_count: ["Confira as parcelas: pelo menos duas, com R$ 0,01 em cada uma e dentro do calendário."],
  });
});

test("category, type and series edits report their fields", () => {
  assert.deepEqual(validateForm(categoryInput, { name: " ", usage_scope: "x", color: "verde", icon: "?" }).fieldErrors, {
    name: ["Informe um nome."],
    usage_scope: ["Escolha onde a categoria é usada."],
    color: ["Escolha uma cor válida."],
    icon: ["Escolha um ícone da lista."],
  });
  assert.deepEqual(validateForm(entryTypeInput, { name: "Fixa", direction: "" }).fieldErrors, {
    direction: ["Escolha Receita ou Despesa."],
  });
  const series = { description: "Aluguel", amount: "1500", category_id: "", entry_type_id: "" };
  assert.equal(validateForm(seriesDetailsInput, series).data.installment_count, undefined);
  assert.deepEqual(validateForm(seriesDetailsInput, { ...series, installment_count: "1" }).fieldErrors, {
    installment_count: ["Informe um número inteiro de pelo menos duas parcelas."],
  });
});

test("login: a valid e-mail and a password; sign-up asks for at least 8 characters", () => {
  assert.deepEqual(validateForm(signInInput, { email: "", password: "" }).fieldErrors, {
    email: ["Informe seu e-mail."], password: ["Informe sua senha."],
  });
  assert.deepEqual(validateForm(signInInput, { email: "nome@", password: "x" }).fieldErrors, {
    email: ["Informe um e-mail válido, como nome@exemplo.com."],
  });
  assert.deepEqual(validateForm(signInInput, { email: " nome@exemplo.com ", password: "x" }).data,
    { email: "nome@exemplo.com", password: "x" });
  assert.deepEqual(validateForm(signUpInput, { email: "nome@exemplo.com", password: "curta" }).fieldErrors, {
    password: ["Use pelo menos 8 caracteres."],
  });
});

test("form input keeps text values only, first value of a repeated name", () => {
  const data = form({ name: "Primeiro" });
  data.append("name", "Segundo");
  data.append("image", new File(["x"], "fundo.png"));
  assert.deepEqual(formInput(data), { name: "Primeiro" });
});
