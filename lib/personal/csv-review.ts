import { z } from "zod";
import type { Suggestion } from "./classification.ts";
import type { CsvRow } from "./csv-input.ts";
import { occurrenceKey, type Occurrence } from "./period.ts";
import { identifier } from "./model.ts";

export type CsvBatch = {
  id: string; created_at: string; first_month: string; last_month: string;
  added: number; linked: number; skipped: number;
};

export const undoInput = z.object({ owner: identifier, batch: identifier, review: z.array(z.object({
  id: identifier, month: z.iso.date(), description: z.string().max(120), source: z.string().max(120),
  decision: z.enum(["remove", "keep", "unlink"]),
})).max(300).nullable() });
export type UndoPlan = NonNullable<z.output<typeof undoInput>["review"]>;

type Candidate = Pick<Occurrence, "id" | "description" | "schedule" | "installment"> & { linked: boolean };
export type ReviewRow = CsvRow & { alreadyImported?: boolean; suggestion?: Suggestion; repeated: boolean; differentAmount: boolean; matches: Candidate[] };
export type CsvReview = { rows: ReviewRow[]; revision: string };

function key(value: string) {
  return value.normalize("NFC").trim().replace(/\s+/g, " ").toLowerCase();
}

/** A batch key is independent of filename, record order, skipped rows' decisions and database IDs. */
export function batchContent(rows: CsvRow[]) {
  // Preserve existing CSV fingerprints. Identical amounts across bank accounts are distinct.
  return JSON.stringify(rows.map(row => row.ofxKey ?? JSON.stringify([
    row.date, row.direction, row.cents, key(row.description),
  ])).sort());
}

export function reviewCsv(rows: CsvRow[], occurrences: Iterable<Occurrence>, linked: Set<string>): ReviewRow[] {
  const repeated = new Set<string>();
  const descriptions = new Map<string, Set<number>>();
  const amountsInFile = new Set(rows.map(row => row.cents));
  const labelsInFile = new Set(rows.map(row => key(row.description)));
  const byAmount = new Map<string, Candidate[]>();
  for (const item of occurrences) {
    const description = key(item.description);
    if (labelsInFile.has(description)) {
      const label = [item.competence, item.direction, description].join(":");
      const amounts = descriptions.get(label) ?? new Set<number>();
      amounts.add(item.amount_cents);
      descriptions.set(label, amounts);
    }
    if (!amountsInFile.has(item.amount_cents)) continue;
    const index = [item.competence, item.direction, item.amount_cents].join(":");
    const matches = byAmount.get(index) ?? [];
    matches.push({ id: item.id, description: item.description, schedule: item.schedule, installment: item.installment,
      linked: linked.has(occurrenceKey(item)) });
    byAmount.set(index, matches);
  }
  let candidates = 0;
  return rows.map(row => {
    const index = [row.date.slice(0, 7), row.direction, row.cents].join(":");
    const identity = index + ":" + key(row.description);
    const duplicate = repeated.has(identity);
    repeated.add(identity);
    const amounts = descriptions.get([row.date.slice(0, 7), row.direction, key(row.description)].join(":"));
    const differentAmount = !!amounts && (!amounts.has(row.cents) || amounts.size > 1);
    const options = byAmount.get(index) ?? [];
    candidates += options.length;
    if (candidates > 4000) throw new RangeError("Há muitos candidatos. Divida o arquivo em lotes menores.");
    const matches = [...options].sort((a, b) =>
      Number(key(b.description) === key(row.description)) - Number(key(a.description) === key(row.description)));
    return { ...row, repeated: duplicate, differentAmount, matches };
  });
}

export function defaultChoice(row: ReviewRow) {
  return row.alreadyImported || row.repeated || row.differentAmount || row.matches.length ? "skip" : "new";
}

export function confirmedClassifications(rows: ReviewRow[], choices: string[], accepted?: (string | null)[]) {
  if (accepted && accepted.length !== rows.length) return null;
  const assignments = [];
  for (const [i, row] of rows.entries()) {
    const id = accepted?.[i];
    if (id && (choices[i] !== "new" || row.suggestion?.id !== id)) return null;
    assignments.push({
      category_id: id ? row.suggestion?.category_id : null,
      entry_type_id: id ? row.suggestion?.entry_type_id : null,
    });
  }
  return assignments;
}

export function reviewTotals(rows: ReviewRow[], choices: string[]) {
  const summary = { added: 0, skipped: 0, linked: 0, income: 0, expense: 0, newBalance: 0 };
  const selected = new Set<string>();
  if (choices.length !== rows.length) return null;
  for (const [i, row] of rows.entries()) {
    const choice = choices[i];
    if (row.alreadyImported && choice !== "skip") return null;
    summary[row.direction] += row.cents;
    if (choice === "skip") summary.skipped++;
    else if (choice === "new") {
      summary.added++;
      summary.newBalance += row.direction === "income" ? row.cents : -row.cents;
    } else {
      const occurrence = choice + ":" + row.date.slice(0, 7);
      if (selected.has(occurrence) || !row.matches.some(match => match.id === choice && !match.linked)) return null;
      selected.add(occurrence);
      summary.linked++;
    }
  }
  return { ...summary, balance: summary.income - summary.expense };
}
