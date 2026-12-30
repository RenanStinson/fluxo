import { z } from "zod";
import { entryAmount, financialMonthInput, identifier, namedItem } from "./model.ts";
import { currentFinancialDate } from "./period.ts";

export const goalInput = namedItem.extend({
  owner: identifier,
  id: identifier,
  target: entryAmount,
  mode: z.enum(["create", "edit"]),
});

export const goalReference = z.object({ owner: identifier, goal: identifier });
export const movementReference = goalReference.extend({ id: identifier });
export const movementInput = movementReference.extend({
  month: financialMonthInput.refine(month => month <= currentFinancialDate().slice(0, 7),
    "Escolha o mês atual ou um mês anterior."),
  kind: z.enum(["deposit", "withdraw"], { error: "Escolha um aporte ou uma retirada." }),
  amount: entryAmount,
});

export type ReserveGoal = { id: string; name: string; target_cents: number };
export type ReserveMovement = { id: string; goal_id: string; month: string; change_cents: number };

export function reserveProgress(target: number, movements: ReserveMovement[], month: string) {
  let saved = 0;
  let deposits = 0;
  let withdrawals = 0;
  const records: ReserveMovement[] = [];
  for (const movement of movements) {
    const period = movement.month.slice(0, 7);
    if (period > month) continue;
    saved += movement.change_cents;
    if (period !== month) continue;
    records.push(movement);
    if (movement.change_cents > 0) deposits += movement.change_cents;
    else withdrawals -= movement.change_cents;
  }
  return {
    saved, deposits, withdrawals, records,
    remaining: Math.max(0, target - saved),
    percent: Math.min(100, Math.floor(saved * 100 / target)),
  };
}
