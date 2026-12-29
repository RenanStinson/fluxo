import { z } from "zod";
import { categorySupports, directionInput, identifier, type Category, type EntryType } from "./model.ts";

function normalize(text: string) {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("pt-BR").trim().replace(/\s+/g, " ");
}

function validNeedle(value: string) {
  return value.length >= 2 && /[\p{L}\p{N}]/u.test(value);
}

const optionalTarget = z.union([identifier, z.literal("")]).transform(id => id || null);
export const ruleReference = z.object({ owner: identifier, id: identifier });
export const ruleState = ruleReference.extend({ active: z.enum(["true", "false"]) });
export const ruleInput = z.object({
  owner: identifier,
  id: z.union([identifier, z.literal("")]),
  direction: directionInput,
  pattern: z.string().trim().min(2, "Use pelo menos 2 caracteres.").max(80, "Use até 80 caracteres.")
    .refine(text => validNeedle(normalize(text)), "Use um trecho com letras ou números."),
  priority: z.string().regex(/^[1-9]\d{0,3}$/, "Use um número entre 1 e 9999.").transform(Number),
  category_id: optionalTarget,
  entry_type_id: optionalTarget,
}).refine(rule => rule.category_id || rule.entry_type_id, {
  path: ["category_id"], error: "Escolha uma categoria, um tipo ou os dois.",
});

export type ClassificationRule = Omit<z.output<typeof ruleInput>, "owner"> & { active: boolean };
export type RuleBook = { owner: string; rules: ClassificationRule[] };
export type Suggestion = Pick<ClassificationRule, "id" | "pattern" | "priority" | "category_id" | "entry_type_id"> & {
  category: string | null;
  type: string | null;
};

export function availableTargets(rule: ClassificationRule, categories: Category[], types: EntryType[]) {
  const category = categories.find(c => c.id === rule.category_id && c.active && categorySupports(c, rule.direction));
  const type = types.find(t => t.id === rule.entry_type_id && t.active && t.direction === rule.direction);
  const valid = (!rule.category_id || !!category) && (!rule.entry_type_id || !!type) && !!(type || category);
  return { category, type, valid };
}

/** Resolve each account's active targets once, even for a 300-row CSV. */
export function prepareRules(rules: ClassificationRule[], categories: Category[], types: EntryType[]) {
  return rules.filter(rule => rule.active).flatMap(rule => {
    const { category, type, valid } = availableTargets(rule, categories, types);
    const needle = normalize(rule.pattern);
    if (!valid || !validNeedle(needle)) return [];
    const { id, pattern, priority, category_id, entry_type_id } = rule;
    const suggestion: Suggestion = { id, priority, pattern, category_id, entry_type_id,
      category: category?.name ?? null, type: type?.name ?? null };
    return [{ direction: rule.direction, needle, suggestion }];
  }).sort((a, b) => a.suggestion.priority - b.suggestion.priority);
}

export function suggestClassification(rules: ReturnType<typeof prepareRules>, description: string, direction: string,
  category = "", type = ""): Suggestion | undefined {
  const text = normalize(description);
  const winner = rules.find(rule => rule.direction === direction && text.includes(rule.needle))?.suggestion;
  if (!winner) return;
  const category_id = category ? null : winner.category_id;
  const entry_type_id = type ? null : winner.entry_type_id;
  if (!category_id && !entry_type_id) return;
  return { ...winner, category_id, entry_type_id, category: category_id ? winner.category : null,
    type: entry_type_id ? winner.type : null };
}

export function suggestionDetails(item: Suggestion) {
  return [item.category && "Categoria: " + item.category, item.type && "Tipo: " + item.type].filter(Boolean).join(" · ");
}
