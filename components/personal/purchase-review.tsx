"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { FeatureBadge } from "@/components/feature-badge";
import type { Category, EntryType } from "@/lib/personal/model";
import { EntryForm } from "./entry-form";
import { usePurchaseReview } from "./purchase-draft";

export function ReviewEntry({ id, owner, categories, types }: {
  id: string;
  owner: string;
  categories: Category[];
  types: EntryType[];
}) {
  const { draft, update } = usePurchaseReview();
  const router = useRouter();
  const [saved, setSaved] = useState("");
  if (saved) return <div className="flex flex-col gap-3" role="status">
    <p>{saved}</p>
    <Button asChild><Link href="/dashboard/projecao" replace>Conferir projeção atualizada</Link></Button>
  </div>;
  if (!draft || draft.id !== id || draft.owner !== owner) {
    return <div className="flex flex-col gap-3" role="status">
      <p>Esta simulação foi descartada ou expirou. Confira o Extrato antes de simular novamente.</p>
      <Button asChild variant="outline"><Link href="/dashboard/projecao">Voltar à projeção</Link></Button>
    </div>;
  }

  return <div className="flex flex-col gap-4">
    <h2 className="font-semibold">Revisar compra <FeatureBadge feature="FLX-04" /></h2>
    <p className="text-sm text-muted-foreground">
      Confira a despesa antes de salvar. Se alterar o valor ou o parcelamento, o saldo pode mudar em relação à simulação.
    </p>
    <EntryForm key={draft.id} review={draft} categories={categories} types={types}
      month={draft.expense.starts_on.slice(0, 7)} hero onSaved={message => { setSaved(message); update(null); }} />
    <Button variant="outline" onClick={() => { update(null); router.replace("/dashboard/projecao"); }}>
      Descartar e voltar à projeção
    </Button>
  </div>;
}
