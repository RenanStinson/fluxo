"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { undoCsv } from "@/lib/personal/csv-actions";
import type { CsvBatch, UndoPlan } from "@/lib/personal/csv-review";
import { formatCompetence } from "@/lib/personal/period";
import { statementHref } from "@/lib/personal/statement";
import { ConfirmDialog } from "./confirm-dialog";

const dateTime = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" });
const outcomes = { remove: "Remover", unlink: "Desvincular e manter", keep: "Preservar após alteração ou conferência" };

function BatchCard({ batch, owner, onUndone }: { batch: CsvBatch; owner: string; onUndone: (notice: string) => void }) {
  const [pending, start] = useTransition();
  const [review, setReview] = useState<UndoPlan | null>(null);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const removed = review?.filter(item => item.decision === "remove").length ?? 0;
  const kept = (review?.length ?? 0) - removed;
  const missing = batch.added + batch.linked - (review?.length ?? 0);

  function request(plan: UndoPlan | null) {
    setOpen(false);
    setError("");
    start(async () => {
      try {
        const result = await undoCsv({ owner, batch: batch.id, review: plan });
        if (!result.ok) {
          setReview(null);
          setError(result.message);
        } else if (plan) {
          onUndone(`Importação desfeita. Removidos: ${removed}. Preservados: ${kept}.`);
        } else {
          setReview(result.plan);
        }
      } catch {
        setError("Confira a conexão e atualize o histórico antes de tentar de novo.");
      }
    });
  }

  return <Card>
    <CardContent className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h4 className="font-medium"><time dateTime={batch.created_at}>{dateTime.format(new Date(batch.created_at))}</time></h4>
          <p className="text-sm text-muted-foreground">{formatCompetence(batch.first_month.slice(0, 7))}
            {batch.last_month !== batch.first_month && " a " + formatCompetence(batch.last_month.slice(0, 7))}</p>
          <p className="text-sm">Criados: {batch.added} · Vinculados: {batch.linked} · Ignorados: {batch.skipped}</p>
        </div>
        <Button type="button" variant="outline" className="min-h-11" disabled={pending}
          onClick={() => review ? setReview(null) : request(null)}>
          {pending ? "Aguarde…" : review ? "Fechar revisão" : "Revisar lote"}
        </Button>
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {review && <>
        <p role="status" className="text-sm">A remover: {removed}. A manter: {kept}.
          {missing > 0 && ` Já excluídos: ${missing}.`}</p>
        <ul className="max-h-80 divide-y overflow-y-auto" aria-label="Efeito da reversão" tabIndex={0}>
          {review.map(item => <li key={item.id + item.month}>
            <Link prefetch={false} className="block rounded py-3 text-sm wrap-anywhere hover:underline focus-visible:outline-2 focus-visible:-outline-offset-2"
              href={statementHref(item.month.slice(0, 7)) + "&ocorrencia=" + item.id}>
              <span className="font-medium">{item.description}</span> · {formatCompetence(item.month.slice(0, 7))}
              {item.description !== item.source && <span className="block">No arquivo: {item.source}</span>}
              <span className="block text-muted-foreground">{outcomes[item.decision]}</span>
            </Link>
          </li>)}
        </ul>
        <Button ref={trigger} variant="destructive" className="min-h-11 self-start" disabled={pending}
          onClick={() => setOpen(true)}>Desfazer importação</Button>
        <ConfirmDialog open={open} onOpenChange={setOpen} title="Desfazer importação?" returnFocus={trigger}
          description={`Remover lançamentos sem alterações: ${removed}. Preservar lançamentos vinculados, editados ou conferidos: ${kept}. O lote e seus vínculos sairão do histórico.`}
          confirmLabel="Desfazer lote" onConfirm={() => request(review)} />
      </>}
    </CardContent>
  </Card>;
}

export function CsvHistory({ batches, owner }: { batches: CsvBatch[]; owner: string }) {
  const [message, setMessage] = useState("");
  const status = useRef<HTMLParagraphElement>(null);
  return <>
    <p role="status" tabIndex={-1} ref={status} className={message ? "text-sm" : "sr-only"}>{message}</p>
    {!batches.length && <p className="text-sm text-muted-foreground">Nenhum lote nesta página.</p>}
    {batches.map(batch => <BatchCard batch={batch} owner={owner} key={batch.id}
      onUndone={notice => { setMessage(notice); status.current?.focus(); }} />)}
  </>;
}
