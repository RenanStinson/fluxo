import Papa from "papaparse";
import { z } from "zod";
import { directionInput, entryDetailsInput, identifier } from "./model.ts";
import { financialMonthPattern } from "./period.ts";

export const maxBytes = 512 * 1024;
export const maxRows = 300;
const column = z.number().int().min(0).max(31);
export const mappingInput = z.object({
  date: column, description: column, amount: column, direction: z.number().int().min(-1).max(31),
  decimal: z.enum([",", "."]),
}).refine(({ date, description, amount, direction }) => {
  const columns = [date, description, amount, direction].filter(index => index >= 0);
  return new Set(columns).size === columns.length;
}, { error: "Selecione uma coluna diferente para cada campo." });
export type ColumnMapping = z.input<typeof mappingInput>;
export type CsvTable = { headers: string[]; lines: string[][]; mapping: ColumnMapping };

function normalized(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();
}

export function readCsv(text: string): CsvTable {
  if (new TextEncoder().encode(text).length > maxBytes) throw new Error("Use um CSV de até 512 KiB.");
  if (/[\u0000\ufffd]/.test(text)) throw new Error("Exporte o arquivo em CSV com codificação UTF-8.");
  const { data, errors } = Papa.parse<string[]>(text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n"), {
    delimitersToGuess: [";", ",", "\t"], skipEmptyLines: "greedy", comments: false, preview: maxRows + 2,
  });
  if (errors.length) throw new Error("Verifique aspas e separadores. Use vírgula, ponto e vírgula ou tabulação.");
  const [headers, ...lines] = data;
  if (!headers || !lines.length) throw new Error("Inclua um cabeçalho e pelo menos uma movimentação.");
  if (lines.length > maxRows || headers.length > 32) throw new Error("Use até 300 movimentações e 32 colunas por arquivo.");
  if (headers.length < 3 || headers.some(label => !label.trim() || label.length > 120)) {
    throw new Error("Dê um título a cada coluna. Inclua data, descrição e valor.");
  }
  const bad = lines.findIndex(row => row.length !== headers.length);
  if (bad !== -1) throw new Error(`Registro ${bad + 1}: confira a quantidade de colunas e o separador.`);
  const find = (pattern: RegExp) => headers.findIndex(label => pattern.test(normalized(label)));
  return {
    headers, lines, mapping: {
      date: find(/^(data|competencia|mes|date|data do lancamento|data da transacao)$/),
      description: find(/^(descricao|historico|lancamento|description|nome|memo)$/),
      amount: find(/^(valor( \((brl|r\$)\))?|valor em reais|montante|amount)$/),
      direction: find(/^(natureza|direcao|direction|credito.debito)$/),
      decimal: ",",
    },
  };
}

function csvDate(raw: string) {
  const value = raw.trim().replace(/^(\d{2})\/(\d{2})\/(\d{4})$/, "$3-$2-$1")
    .replace(/^(\d{2})\/(\d{4})$/, "$2-$1");
  if (!financialMonthPattern.test(value.slice(0, 7))) return null;
  if (value.length === 7) return value;
  return z.iso.date().safeParse(value).data ?? null;
}

const moneyPatterns = {
  ",": /^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?$/,
  ".": /^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/,
};

function csvAmount(value: string, decimal: ColumnMapping["decimal"]) {
  const token = value.trim().replace(/^([+-]?)\s*(?:R\$|BRL)\s*/i, "$1")
    .replace(/^\(([^()]+)\)$/, "-$1").replace("−", "-");
  const unsigned = token.replace(/^[+-]/, "");
  if (!moneyPatterns[decimal].test(unsigned)) return null;
  const [whole, fraction = ""] = unsigned.split(decimal);
  const cents = Number(whole.replace(/[.,]/g, "")) * 100 + Number(fraction.padEnd(2, "0"));
  if (!Number.isSafeInteger(cents) || cents < 1 || cents > 1000000000) return null;
  return { cents, negative: token.startsWith("-"), positive: token.startsWith("+") };
}

function nature(value: string) {
  switch (normalized(value)) {
    case "income": case "receita": case "entrada": case "credito": case "c": return "income";
    case "expense": case "despesa": case "saida": case "debito": case "d": return "expense";
    default: return null;
  }
}

export const csvRow = z.object({
  ofxKey: z.string().regex(/^[a-f0-9]{64}$/).optional(),
  date: z.string().max(10).refine(value => csvDate(value) === value && value.length >= 7, "Data inválida."),
  description: entryDetailsInput.shape.description.refine(text => !text.includes("\0"), "Descrição inválida."),
  direction: directionInput,
  cents: z.number().int().min(1).max(1000000000),
});
export type CsvRow = z.output<typeof csvRow>;
const statementRows = z.array(csvRow).min(1).max(maxRows).refine(rows => {
  const keys = rows.flatMap(row => row.ofxKey ? [row.ofxKey] : []);
  return !keys.length || keys.length === rows.length && new Set(keys).size === rows.length &&
    rows.every(row => row.date.length === 10);
}, "Confira a identificação das movimentações OFX.");
export const previewInput = z.object({ owner: identifier, rows: statementRows });
export const commitInput = previewInput.extend({
  revision: z.string().regex(/^[a-f0-9]{64}$/),
  accepted: z.array(identifier.nullable()).max(maxRows).optional(),
  choices: z.array(z.union([z.enum(["new", "skip"]), identifier])).min(1).max(maxRows),
});

export function mapCsv(table: CsvTable, fields: ColumnMapping) {
  const checked = mappingInput.safeParse(fields);
  if (!checked.success) return { rows: [], errors: ["Escolha colunas diferentes para data, descrição, valor e natureza."] };
  const { date, description, amount, direction, decimal } = checked.data;
  const currency = table.headers.findIndex(name => /^(moeda|currency)$/.test(normalized(name)));
  const rows: CsvRow[] = [];
  const errors: string[] = [];
  for (const [index, line] of table.lines.entries()) {
    const day = csvDate(line[date] ?? "");
    const money = csvAmount(line[amount] ?? "", decimal);
    const label = entryDetailsInput.shape.description.safeParse(line[description]);
    const kind = direction < 0 ? (money?.negative ? "expense" : "income") : nature(line[direction] ?? "");
    const issues: string[] = [];
    if (currency >= 0 && !/^(?:BRL|R\$|real|reais)$/i.test(line[currency].trim())) issues.push("use somente reais (BRL)");
    if (!day) issues.push("data inválida");
    if (!money) issues.push("confira o valor e o separador decimal");
    if (!label.success) issues.push("use uma descrição de 1 a 120 caracteres");
    if (!kind) issues.push("natureza desconhecida");
    if (kind === "income" && money?.negative || kind === "expense" && money?.positive) issues.push("sinal incompatível com a natureza");
    if (issues.length || !day || !money || !kind || !label.success) {
      errors.push(`Registro ${index + 1}: ${issues.join(", ")}.`);
      continue;
    }
    rows.push({ date: day, description: label.data, direction: kind, cents: money.cents });
  }
  return { rows: errors.length ? [] : rows, errors };
}
