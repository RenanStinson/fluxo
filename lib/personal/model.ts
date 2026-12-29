import { z } from "zod";
import { cardOpacityRange, themes } from "./appearance.ts";
import { financialMonthPattern, installmentPlan } from "./period.ts";

// Os esquemas validam os formulários no navegador (erros por campo) e de novo nas Server Actions.
// As mensagens aparecem junto de cada campo, por isso dizem o que corrigir.

export const identifier = z.uuid({ error: "Item inválido." });
const optionalId = z.union([identifier, z.literal("")], { error: "Escolha uma opção da lista." })
  .transform((value) => value || null);

export const namedItem = z.object({
  name: z.string({ error: "Informe um nome." }).trim().min(1, "Informe um nome.").max(72, "Use até 72 caracteres."),
});
export const directionInput = z.enum(["income", "expense"], { error: "Escolha Receita ou Despesa." });
export const entryTypeInput = namedItem.extend({ direction: directionInput });
export const categoryUsages = { expense: "Despesas", income: "Receitas", both: "Receitas e despesas" } as const;
export const categoryIcons = {
  food: "Alimentação", home: "Moradia", transport: "Transporte", fuel: "Combustível", health: "Saúde",
  education: "Educação", leisure: "Lazer", shopping: "Compras", subscriptions: "Assinaturas", bills: "Contas",
  services: "Serviços", salary: "Salário", commission: "Comissão", investment: "Investimentos", rent: "Aluguel",
  sales: "Vendas", extra: "Renda extra", other: "Outros",
} as const;
export const categoryInput = namedItem.extend({
  usage_scope: z.enum(Object.keys(categoryUsages) as Array<keyof typeof categoryUsages>,
    { error: "Escolha onde a categoria é usada." }),
  color: z.string({ error: "Escolha uma cor." }).regex(/^#[\da-fA-F]{6}$/, "Escolha uma cor válida."),
  icon: z.enum(Object.keys(categoryIcons) as Array<keyof typeof categoryIcons>, { error: "Escolha um ícone da lista." }),
});
export const scheduleInput = z.enum(["once", "monthly", "installments"], { error: "Escolha a modalidade." });
export const financialMonthInput = z.string({ error: "Informe o mês." })
  .regex(financialMonthPattern, "Informe um mês válido, entre janeiro de 1900 e dezembro de 9999.");
export const confirmationInput = z.object({
  owner: identifier,
  entry: identifier,
  month: financialMonthInput,
  confirmed: z.boolean(),
});

const installmentMessage = "Informe um número inteiro de pelo menos duas parcelas.";
export const installmentCountInput = z.string({ error: installmentMessage }).regex(/^\d+$/, installmentMessage)
  .transform(Number).pipe(z.number().int(installmentMessage).min(2, installmentMessage));
export const amountMessage = "Informe um valor maior que R$ 0,00, com até duas casas decimais.";
export const entryAmount = z.string({ error: amountMessage }).trim()
  .regex(/^(?:\d{1,8}(?:[.,]\d{1,2})?|\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?)$/, amountMessage)
  .transform((value) => {
    const normalized = value.includes(",") || /\.\d{3}$/.test(value)
      ? value.replaceAll(".", "").replace(",", ".")
      : value;
    const [whole, fraction = ""] = normalized.split(".");
    return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  }).pipe(z.number().int().min(1, amountMessage).max(1000000000, "O valor máximo é R$ 10.000.000,00."));

export const entryDetailsInput = z.object({
  description: z.string({ error: "Descreva o lançamento." }).trim()
    .min(1, "Descreva o lançamento.").max(120, "Use até 120 caracteres."),
  amount: entryAmount,
  category_id: optionalId,
  entry_type_id: optionalId,
});

export const templateInput = entryDetailsInput.omit({ amount: true }).extend({
  direction: directionInput,
  schedule: scheduleInput,
}).refine(item => item.schedule !== "installments" || item.direction === "expense", {
  path: ["schedule"], error: "Parcelamento disponível apenas para despesas.",
});

export type EntryTemplate = z.output<typeof templateInput> & { id: string };
export const templateReference = z.object({ owner: identifier, id: identifier });

export const entryInput = entryDetailsInput.extend({
  direction: directionInput,
  competence: financialMonthInput,
  schedule: scheduleInput,
  installment_count: z.string().optional(),
}).refine(({ direction, schedule, installment_count, amount, competence }) => {
  if (schedule !== "installments") return true;
  const count = installmentCountInput.safeParse(installment_count);
  return direction === "expense" && count.success && installmentPlan(amount, count.data, competence) !== null;
}, {
  path: ["installment_count"],
  error: "Confira as parcelas: pelo menos duas, com R$ 0,01 em cada uma e dentro do calendário.",
}).transform(({ amount, competence, installment_count, ...data }) => ({
  ...data,
  amount_cents: amount,
  starts_on: competence + "-01",
  installment_count: data.schedule === "installments" ? Number(installment_count) : null,
}));

/** Edição de uma ocorrência de série: os detalhes e, nas parcelas, a quantidade. */
export const seriesDetailsInput = entryDetailsInput.extend({
  installment_count: installmentCountInput.optional(),
});

export const appearanceInput = z.object({
  theme: z.enum(themes, { error: "Escolha um tema." }),
  accent_color: z.string({ error: "Escolha uma cor." }).regex(/^#[\da-fA-F]{6}$/, "Escolha uma cor válida.")
    .transform((value) => value.toLowerCase()),
  card_opacity: z.string({ error: "Informe a opacidade." }).regex(/^\d{2,3}$/, "Informe uma opacidade entre 40 e 100.")
    .transform(Number)
    .pipe(z.number().int().min(cardOpacityRange.min, "Informe uma opacidade entre 40 e 100.")
      .max(cardOpacityRange.max, "Informe uma opacidade entre 40 e 100.")),
});

export type NewEntry = z.output<typeof entryInput>;
export type Entry = NewEntry & { id: string; created_at: string; ends_on: string | null };
export const seriesScopeInput = z.enum(["month", "forward", "all"], { error: "Escolha o alcance da alteração." });
export type SeriesScope = z.output<typeof seriesScopeInput>;
export type SeriesAdjustment = { entry_id: string; applies_on: string; scope: Exclude<SeriesScope, "all"> } & (
  { deleted: true } | ({ deleted: false } & Pick<Entry, "description" | "amount_cents" | "category_id" | "entry_type_id">)
);
export type NamedItem = z.output<typeof namedItem> & { id: string };
export type Category = z.output<typeof categoryInput> & { id: string; active: boolean };
export type EntryType = NamedItem & { direction: z.output<typeof directionInput>; active: boolean };
export type Appearance = z.output<typeof appearanceInput>;

export function categorySupports(category: Category, direction: Entry["direction"]) {
  return category.usage_scope === direction || category.usage_scope === "both";
}
