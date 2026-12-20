import { z } from "zod";
import { cardOpacityRange, themes } from "./appearance.ts";
import { financialMonthPattern, installmentPlan } from "./period.ts";

export const identifier = z.uuid();
const optionalId = z.union([identifier, z.literal("")]).transform((value) => value || null);

export const namedItem = z.object({ name: z.string().trim().min(1).max(72) });
export const directionInput = z.enum(["income", "expense"]);
export const categoryUsages = { expense: "Despesas", income: "Receitas", both: "Receitas e despesas" } as const;
export const categoryIcons = {
  food: "Alimentação", home: "Moradia", transport: "Transporte", fuel: "Combustível", health: "Saúde",
  education: "Educação", leisure: "Lazer", shopping: "Compras", subscriptions: "Assinaturas", bills: "Contas",
  services: "Serviços", salary: "Salário", commission: "Comissão", investment: "Investimentos", rent: "Aluguel",
  sales: "Vendas", extra: "Renda extra", other: "Outros",
} as const;
export const categoryInput = namedItem.extend({
  usage_scope: z.enum(Object.keys(categoryUsages) as Array<keyof typeof categoryUsages>),
  color: z.string().regex(/^#[\da-fA-F]{6}$/),
  icon: z.enum(Object.keys(categoryIcons) as Array<keyof typeof categoryIcons>),
});
export const scheduleInput = z.enum(["once", "monthly", "installments"]);
export const financialMonthInput = z.string().regex(financialMonthPattern);
export const installmentCountInput = z.string().regex(/^\d+$/).transform(Number).pipe(z.number().int().min(2));
export const entryAmount = z.string().trim()
  .regex(/^(?:\d{1,8}(?:[.,]\d{1,2})?|\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?)$/)
  .transform((value) => {
    const normalized = value.includes(",") || /\.\d{3}$/.test(value)
      ? value.replaceAll(".", "").replace(",", ".")
      : value;
    const [whole, fraction = ""] = normalized.split(".");
    return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  }).pipe(z.number().int().min(1).max(1000000000));

export const entryDetailsInput = z.object({
  description: z.string().trim().min(1).max(120),
  amount: entryAmount,
  category_id: optionalId,
  entry_type_id: optionalId,
});

export const entryInput = entryDetailsInput.extend({
  direction: directionInput,
  competence: financialMonthInput,
  schedule: scheduleInput,
  installment_count: z.string().optional(),
}).refine(({ direction, schedule, installment_count, amount, competence }) => {
  if (schedule !== "installments") return true;
  const count = installmentCountInput.safeParse(installment_count);
  return direction === "expense" && count.success && installmentPlan(amount, count.data, competence) !== null;
}, { path: ["installment_count"] }).transform(({ amount, competence, installment_count, ...data }) => ({
  ...data,
  amount_cents: amount,
  starts_on: competence + "-01",
  installment_count: data.schedule === "installments" ? Number(installment_count) : null,
}));

export const appearanceInput = z.object({
  theme: z.enum(themes),
  accent_color: z.string().regex(/^#[\da-fA-F]{6}$/).transform((value) => value.toLowerCase()),
  card_opacity: z.string().regex(/^\d{2,3}$/).transform(Number)
    .pipe(z.number().int().min(cardOpacityRange.min).max(cardOpacityRange.max)),
});

export type Entry = z.output<typeof entryInput> & { id: string; created_at: string; ends_on: string | null };
export const seriesScopeInput = z.enum(["month", "forward", "all"]);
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

