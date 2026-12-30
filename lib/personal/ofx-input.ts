import { z } from "zod";
import { csvRow, maxBytes, maxRows, type CsvRow } from "./csv-input.ts";

type Element = { tag: string; value: string; children: Element[] };
export type OfxRow = CsvRow & { ofxKey: string };

function incompatible(): never {
  throw new Error("OFX incompatível ou incompleto. Exporte um extrato de uma única conta bancária em reais (OFX 1 ou 2).");
}

function decode(bytes: Uint8Array) {
  if (bytes.length > maxBytes) throw new Error("Use um OFX de até 512 KiB.");
  const header = new TextDecoder("windows-1252").decode(bytes.slice(0, 1024));
  const charset = /(?:CHARSET\s*:\s*|encoding\s*=\s*["'])([\w-]+)/i.exec(header)?.[1] ?? "";
  const latin = /^(?:windows-1252|1252|iso-8859-1)$/i.test(charset);
  if (charset && !latin && !/^(?:utf-?8|65001|none|us-ascii)$/i.test(charset)) {
    throw new Error("Exporte o OFX em UTF-8 ou Windows-1252.");
  }
  return new TextDecoder(latin ? "windows-1252" : "utf-8", { fatal: true }).decode(bytes);
}

function unescapeText(value: string) {
  const entities: Record<string, string> = { amp: "&", quot: '"', apos: "'", lt: "<", gt: ">" };
  return value.replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (_, code: string) => {
    if (code[0] !== "#") return entities[code.toLowerCase()];
    const n = Number(code.slice(1).replace(/^x/i, "0x"));
    if (!Number.isInteger(n) || n < 32 || n > 0x10ffff || n >= 0xd800 && n <= 0xdfff) incompatible();
    return String.fromCodePoint(n);
  });
}

// OFX 1 allows omitted closing tags only on scalar fields. Aggregates must balance.
function documentRoot(source: string) {
  const start = source.search(/<OFX>/i);
  if (start < 0 || /[\0\ufffd]|<!/i.test(source)) incompatible();
  const header = source.slice(0, start).trim();
  if (header.length > 1024) incompatible();
  const sgml = /^OFXHEADER:\s*100\b/i.test(header) && /VERSION:\s*1\d\d\b/i.test(header);
  if (sgml && /[<>]/.test(header)) incompatible();
  const version = /\bVERSION\s*=\s*["'](\d+)["']/i.exec(header)?.[1];
  if (version && !/^2\d{2}$/.test(version)) incompatible();
  if (header && !sgml && !/^(?:<\?xml\s[^<>]*\?>\s*)?(?:<\?OFX\s[^<>]*\?>)?$/i.test(header)) incompatible();
  const root: Element = { tag: "", value: "", children: [] };
  const stack = [root];
  const tokens = /<(\/?)([A-Z][A-Z0-9_.-]*)(\/?)>|([^<]+)/iy;
  tokens.lastIndex = start;
  let position = start;
  let count = 0;
  while (position < source.length) {
    const match = tokens.exec(source);
    if (!match || ++count > 60000) incompatible();
    position = tokens.lastIndex;
    const [, close, name, empty, raw] = match;
    let parent = stack.at(-1)!;
    if (raw !== undefined) {
      if (!raw.trim()) continue;
      if (!parent.tag || parent.children.length) incompatible();
      parent.value = unescapeText(raw.trim());
      continue;
    }
    const tag = name.toUpperCase();
    if (sgml && parent.value && (!close || parent.tag !== tag)) {
      stack.pop();
      parent = stack.at(-1)!;
    }
    if (close) {
      if (empty || tag !== parent.tag) incompatible();
      stack.pop();
    } else {
      if (parent.value || stack.length > 24) incompatible();
      const item: Element = { tag, value: "", children: [] };
      parent.children.push(item);
      if (!empty) stack.push(item);
    }
  }
  if (stack.length !== 1 || root.children.length !== 1 || root.children[0].tag !== "OFX") incompatible();
  return root.children[0];
}

function one(parent: Element, tag: string) {
  const values = parent.children.filter(item => item.tag === tag);
  if (values.length !== 1) incompatible();
  return values[0];
}

function field(parent: Element, tag: string) {
  const value = one(parent, tag).value;
  if (!value) incompatible();
  return value;
}

function transaction(item: Element, index: number) {
  const error = (message: string): never => { throw new Error("Movimentação " + (index + 1) + ": " + message); };
  const fields = new Map<string, string>();
  for (const { tag, value, children } of item.children) {
    if (["CORRECTFITID", "CORRECTACTION", "CURRENCY", "ORIGCURRENCY", "REVERSALFITID"].includes(tag)) {
      error("correção ou conversão de moeda incompatível. Confira no banco e exporte em CSV.");
    }
    if (tag === "STMTTRN") incompatible();
    if (children.length) continue;
    if (fields.has(tag)) error("campo repetido. Exporte o extrato novamente.");
    fields.set(tag, value);
  }
  const fitid = fields.get("FITID");
  if (!fitid || fitid.length > 255) return error("identificador bancário (FITID) ausente ou inválido.");
  const posted = fields.get("DTPOSTED") ?? "";
  const stamp = /^(\d{4})(\d\d)(\d\d)(?:([01]\d|2[0-3])(?:[0-5]\d(?:[0-5]\d(?:\.\d+)?)?)?)?(?:\[[+-]?\d{1,2}(?:\.\d+)?(?::[^\]]+)?\])?$/.exec(posted);
  if (!stamp) return error("data de lançamento inválida.");
  const date = stamp.slice(1, 4).join("-");
  if (!z.iso.date().safeParse(date).success) return error("data de lançamento inválida.");
  const amount = /^([+-]?)(\d{1,15})(?:[.,](\d{1,2})0*)?$/.exec(fields.get("TRNAMT") ?? "");
  if (!amount) return error("valor inválido. Use reais e centavos sem separador de milhares.");
  const cents = Number(amount[2]) * 100 + Number((amount[3] ?? "").padEnd(2, "0"));
  const direction = amount[1] === "-" ? "expense" : "income";
  const description = (fields.get("MEMO") || fields.get("NAME") || "").replace(/\s+/g, " ");
  const row = csvRow.safeParse({ date, description, direction, cents });
  if (!row.success) return error("confira a data, o valor diferente de zero e a descrição de 1 a 120 caracteres.");
  return { row: row.data, fitid };
}

export async function readOfx(bytes: Uint8Array, owner: string): Promise<OfxRow[]> {
  const root = documentRoot(decode(bytes));
  if (root.children.some(item => /^(CREDITCARD|INVSTMT|LOANSTMT)/.test(item.tag))) incompatible();
  const response = one(one(root, "BANKMSGSRSV1"), "STMTTRNRS");
  const statement = one(response, "STMTRS");
  if (response.children.some(element => element.tag === "STATUS") && field(one(response, "STATUS"), "CODE") !== "0") {
    throw new Error("O banco indicou erro no extrato. Exporte outro arquivo antes de continuar.");
  }
  if (statement.children.some(element => element.tag === "BANKTRANLISTP" || element.tag === "BANKTRANLISTPENDING")) {
    throw new Error("Exporte somente as movimentações efetivadas, sem pendências.");
  }
  if (field(statement, "CURDEF") !== "BRL") throw new Error("Use um extrato em reais (BRL).");
  const account = one(statement, "BANKACCTFROM");
  const bank = field(account, "BANKID");
  const number = field(account, "ACCTID");
  const list = one(statement, "BANKTRANLIST");
  if (list.children.some(item => !["DTSTART", "DTEND", "STMTTRN"].includes(item.tag))) incompatible();
  const items = list.children.filter(item => item.tag === "STMTTRN");
  if (!items.length || items.length > maxRows) throw new Error("Use um OFX com 1 a 300 movimentações.");
  const seen = new Set<string>();
  const encoder = new TextEncoder();
  const transactions = items.map((item, index) => {
    const result = transaction(item, index);
    if (seen.has(result.fitid)) throw new Error("Movimentação " + (index + 1) + ": FITID repetido. Exporte novamente o extrato.");
    seen.add(result.fitid);
    return result;
  });
  return Promise.all(transactions.map(async ({ row, fitid }) => {
    const identity = encoder.encode(JSON.stringify([owner, bank, number, fitid]));
    const hash = await crypto.subtle.digest("SHA-256", identity);
    const ofxKey = Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, "0")).join("");
    return { ...row, ofxKey };
  }));
}
