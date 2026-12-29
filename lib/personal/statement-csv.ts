import type { NamedItem } from "./model.ts";
import type { Occurrence } from "./period.ts";

const columns = [
  "Competência", "Descrição", "Natureza", "Categoria", "Tipo", "Modalidade",
  "Parcela", "Total de parcelas", "Moeda", "Valor (BRL)",
];

const schedules = { once: "Única", monthly: "Recorrente mensal", installments: "Parcelamento" };

// Keep text in a single quoted cell, even across separators and line breaks. Treat
// formula markers after whitespace or invisible characters as literal text.
function textCell(value: string) {
  const normalized = value.normalize("NFKC");
  const unsafe = /^[\s\p{Cf}\p{Cc}]*[=+@-]|^[\t\r\n]/u.test(normalized);
  const escaped = value.replaceAll('"', '""');
  return '"' + (unsafe ? "'" : "") + escaped + '"';
}

export function statementBalance(rows: Occurrence[]) {
  return rows.reduce((balance, row) => balance + (row.direction === "income" ? row.amount_cents : -row.amount_cents), 0);
}

function signedAmount(item: Occurrence) {
  const cents = item.amount_cents;
  const whole = Math.floor(cents / 100);
  const fraction = String(cents % 100).padStart(2, "0");
  return (item.direction === "expense" ? "-" : "") + whole + "," + fraction;
}

export function statementCsv(rows: Occurrence[], categories: NamedItem[], types: NamedItem[]) {
  const categoryNames = new Map(categories.map(item => [item.id, item.name]));
  const typeNames = new Map(types.map(item => [item.id, item.name]));
  const lines = [columns.join(";")];
  for (const item of rows) {
    lines.push([
      item.competence,
      textCell(item.description),
      item.direction === "income" ? "Receita" : "Despesa",
      textCell(categoryNames.get(item.category_id ?? "") ?? "Sem categoria"),
      textCell(typeNames.get(item.entry_type_id ?? "") ?? "Sem tipo"),
      schedules[item.schedule],
      item.installment ?? "",
      item.installment ? item.installment_count : "",
      "BRL",
      signedAmount(item),
    ].join(";"));
  }
  return "\uFEFF" + lines.join("\r\n") + "\r\n";
}
