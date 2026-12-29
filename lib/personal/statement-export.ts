"use server";

import { readCurrentUser } from "@/lib/auth/session";
import { releasedFeature } from "@/lib/beta/model";
import { identifier } from "./model";

/** Recheck the account after confirmation. This action never accepts or returns financial rows. */
export async function confirmStatementExport(expectedOwner: string) {
  if (!releasedFeature("FLX-05")) return { ok: false, message: "A exportação está indisponível. Atualize o Extrato." };
  const { user } = await readCurrentUser();
  if (!user) return { ok: false, message: "A sessão expirou. Entre novamente e abra o Extrato." };
  const owner = identifier.safeParse(expectedOwner);
  if (!owner.success || user.id !== owner.data) {
    return { ok: false, message: "A conta mudou. Atualize o Extrato para conferir os dados da sessão atual." };
  }
  return { ok: true, message: "Exportação autorizada." };
}
