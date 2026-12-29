import { categorySupports, entryInput, type Category, type EntryTemplate, type EntryType } from "./model.ts";
import { formatCompetence } from "./period.ts";

const currency = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const schedules = { once: "Única", monthly: "Recorrente mensal", installments: "Parcelamento" };

export function templateDraft(template: EntryTemplate, categories: Category[], types: EntryType[]) {
  const category = categories.find(item => item.id === template.category_id);
  const type = types.find(item => item.id === template.entry_type_id);
  const categoryId = category?.active && categorySupports(category, template.direction) ? category.id : null;
  const typeId = type?.active && type.direction === template.direction ? type.id : null;
  const warnings = [];
  if (template.category_id && !categoryId) warnings.push("A categoria está desativada ou incompatível.");
  if (template.entry_type_id && !typeId) warnings.push("O tipo está desativado ou incompatível.");
  const label = [template.description, template.direction === "income" ? "Receita" : "Despesa",
    schedules[template.schedule], category?.name, type?.name].filter(Boolean).join(" · ");
  return {
    label, warnings,
    draft: { ...template, category_id: categoryId, entry_type_id: typeId },
  };
}

// The review describes the edited draft, not the original template.
export const templateEntryInput = entryInput.transform(entry => {
  const value = currency.format(entry.amount_cents / 100);
  const period = formatCompetence(entry.starts_on.slice(0, 7));
  const nature = entry.direction === "expense" ? "Despesa" : "Receita";
  const detail = entry.installment_count ? `Total de ${value} em ${entry.installment_count} parcelas a partir de ${period}.`
    : entry.schedule === "monthly" ? `${value} por mês a partir de ${period}.` : `${value} em ${period}.`;
  return { ...entry, preview: `${nature}: ${entry.description}. ${detail}` };
});
