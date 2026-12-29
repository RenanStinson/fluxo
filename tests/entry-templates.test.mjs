import assert from "node:assert/strict";
import test from "node:test";
import { templateInput, templateReference } from "../lib/personal/model.ts";
import { templateDraft, templateEntryInput } from "../lib/personal/templates.ts";

const category = { id: "bd000000-0000-4000-8000-000000000001", name: "Casa", active: true, usage_scope: "both" };
const type = { id: "bd000000-0000-4000-8000-000000000002", name: "Fixa", active: true, direction: "expense" };
const basic = { description: "Aluguel", direction: "expense", schedule: "monthly", category_id: category.id, entry_type_id: type.id };
const template = { ...basic, id: "bd000000-0000-4000-8000-000000000003" };

test("only saves reusable fields, including optional classifications and no financial terms", () => {
  const raw = { ...basic, description: "  Aluguel  ", amount: "220,00", competence: "2026-12",
    installment_count: "7", user_id: category.id, amount_cents: 22000, starts_on: "2026-12-01" };
  assert.deepEqual(templateInput.parse(raw), basic);
  const income = templateInput.parse({ ...basic, direction: "income", category_id: "", entry_type_id: "" });
  assert.equal(income.category_id, null);
  assert.equal(income.entry_type_id, null);
  assert.equal(templateInput.safeParse({ ...basic, schedule: "installments" }).success, true);
  for (const change of [{ description: "  " }, { schedule: "extra" }, { direction: "income", schedule: "installments" },
    { entry_type_id: "not-an-id" }, { direction: "unknown" }, { category_id: "../" }]) {
    assert.equal(templateInput.safeParse({ ...basic, ...change }).success, false);
  }
  assert.equal(templateReference.safeParse({ owner: "wrong", id: template.id }).success, false);
});

test("only prefills available classifications and warns without modifying the saved template", () => {
  const start = templateDraft(template, [category], [type]);
  assert.deepEqual(start.draft, template);
  assert.equal(start.warnings.length, 0);
  const disabled = templateDraft(template, [{ ...category, active: false }], [{ ...type, active: false }]);
  assert.equal(disabled.warnings.length, 2);
  assert.equal(disabled.draft.category_id, null);
  assert.equal(disabled.draft.entry_type_id, null);
  const changed = templateDraft(template, [{ ...category, usage_scope: "income" }], [type]);
  assert.equal(changed.draft.category_id, null);
  assert.equal(changed.draft.entry_type_id, type.id);
  assert.equal(changed.warnings.length, 1);
  assert.equal(templateDraft(template, [], []).warnings.length, 2);
  assert.equal(templateDraft({ ...template, category_id: null, entry_type_id: null }, [], []).warnings.length, 0);
  assert.equal(template.category_id, category.id);
});

test("review requires a fresh month and amount, describes the edited draft and validates installments", () => {
  const fields = { ...basic, description: "Aluguel da loja", competence: "2027-02", amount: "1.155,43" };
  for (const change of [{ competence: "" }, { amount: "" }, { amount: "0" }, { competence: "2027-15" },
    { schedule: "installments" }, { schedule: "installments", installment_count: "3", amount: "0,02" }]) {
    assert.equal(templateEntryInput.safeParse({ ...fields, ...change }).success, false);
  }
  const monthly = templateEntryInput.parse(fields);
  assert.match(monthly.preview, /Aluguel da loja.*1\.155,43 por mês.*fevereiro de 2027/);
  const purchase = templateEntryInput.parse({ ...fields, schedule: "installments", installment_count: "3" });
  assert.match(purchase.preview, /1\.155,43 em 3 parcelas.*fevereiro de 2027/);
  assert.equal(purchase.amount_cents, 115543);
  const receipt = templateEntryInput.parse({ ...fields, direction: "income", schedule: "once", entry_type_id: "" });
  assert.match(receipt.preview, /Receita:/);
  assert.doesNotMatch(receipt.preview, /por mês|parcelas/);
});
