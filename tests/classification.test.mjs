import test from "node:test";
import assert from "node:assert/strict";
import { prepareRules, ruleInput, suggestClassification } from "../lib/personal/classification.ts";
import { confirmedClassifications } from "../lib/personal/csv-review.ts";

const id = i => "ac000000-0000-4000-8000-00000000000" + i;
const category = { id: id(2), name: "Mercado", active: true, usage_scope: "both" };
const type = { id: id(3), name: "Variável", active: true, direction: "expense" };
const base = { owner: id(1), id: "", pattern: "  FEIRA  de   Sábado ", priority: "1",
  direction: "expense", category_id: category.id, entry_type_id: type.id };
const rule = { ...ruleInput.parse(base), id: id(4), active: true };
const fallback = { ...rule, id: id(5), priority: 2, pattern: "Feira", entry_type_id: null };
const prepared = prepareRules([fallback, rule], [category], [type]);

test("valida o trecho literal, a prioridade e pelo menos um destino", () => {
  for (const invalid of [{ pattern: " a " }, { pattern: ".*" }, { pattern: "X".repeat(81) },
    { priority: "0" }, { priority: "10000" }, { priority: "1.2" }, { category_id: "", entry_type_id: "" }]) {
    assert.equal(ruleInput.safeParse({ ...base, ...invalid }).success, false);
  }
  const literal = prepareRules([{ ...rule, pattern: "x.y" }], [category], [type]);
  assert.equal(suggestClassification(literal, "xay", "expense"), undefined);
  assert.equal(suggestClassification(literal, "X.Y", "expense").id, rule.id);
});

test("a primeira regra compatível vence, sem substituir campos manuais", () => {
  const description = "compra Feira de SABADO";
  const suggest = (...args) => suggestClassification(prepared, description, "expense", ...args);
  assert.equal(suggest().id, rule.id);
  assert.equal(suggest(id(7)).category_id, null);
  assert.equal(suggest(id(7)).entry_type_id, type.id);
  assert.equal(suggest("", id(8)).entry_type_id, null);
  assert.equal(suggest(id(7), id(8)), undefined);
  assert.equal(suggestClassification(prepared, description, "income"), undefined);
  assert.equal(suggestClassification(prepared, "outro", "expense"), undefined);
});

test("pula a regra inteira se estiver pausada, incompatível ou indisponível", () => {
  for (const [candidate, types] of [[{ ...rule, active: false }, [type]], [rule, []],
    [rule, [{ ...type, active: false }]], [rule, [{ ...type, direction: "income" }]]]) {
    const rules = prepareRules([candidate, fallback], [category], types);
    assert.equal(suggestClassification(rules, "feira de sábado", "expense").id, fallback.id);
  }
  for (const target of [{ ...category, active: false }, { ...category, usage_scope: "income" }]) {
    assert.deepEqual(prepareRules([rule], [target], [type]), []);
  }
});

test("só confirma a sugestão da própria linha nova, com revisão atual", () => {
  const row = { suggestion: suggestClassification(prepared, "feira de sábado", "expense") };
  const blank = { category_id: null, entry_type_id: null };
  assert.deepEqual(confirmedClassifications([row], ["new"]), [blank]);
  assert.deepEqual(confirmedClassifications([row, row], ["new", "new"], [rule.id, null]),
    [{ category_id: category.id, entry_type_id: type.id }, blank]);
  for (const choice of ["skip", id(9)]) {
    assert.equal(confirmedClassifications([row], [choice], [rule.id]), null);
  }
  assert.equal(confirmedClassifications([row], ["new"], [fallback.id]), null);
  assert.equal(confirmedClassifications([{}], ["new"], [rule.id]), null);
  assert.equal(confirmedClassifications([row], ["new"], []), null);
});
