"use client";

import { useRef, useState, useTransition } from "react";
import { Download, MessageSquare } from "lucide-react";
import { FeatureBadge } from "@/components/feature-badge";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import type { NamedItem } from "@/lib/personal/model";
import { formatCompetence, type Occurrence } from "@/lib/personal/period";
import { statementBalance, statementCsv } from "@/lib/personal/statement-csv";
import { confirmStatementExport } from "@/lib/personal/statement-export";
import { BetaCommentForm } from "./beta-comment-form";
import { ConfirmDialog } from "./confirm-dialog";
import { FinancialAmount } from "./period-entries";

function downloadCsv(csv: string, period: string) {
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  try {
    const link = document.createElement("a");
    link.href = url;
    link.download = `fluxo-extrato-${period}.csv`;
    link.click();
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
}

export function StatementExport({ owner, period, hidden, rows, categories, types }: {
  owner: string;
  period: string;
  hidden: boolean;
  rows: Occurrence[];
  categories: NamedItem[];
  types: NamedItem[];
}) {
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const label = period.length === 4 ? period : formatCompetence(period);

  function download() {
    startTransition(async () => {
      try {
        const result = await confirmStatementExport(owner);
        if (!result.ok) {
          setError(result.message);
          return;
        }
        if (trigger.current) downloadCsv(statementCsv(rows, categories, types), period);
      } catch {
        setError("Não foi possível iniciar o download. Confira sua conexão e tente novamente.");
      }
    });
  }

  return <Collapsible className="ml-auto max-w-full">
    <div className="flex flex-wrap items-center justify-end gap-1">
      <Button ref={trigger} variant="outline" className="min-h-11" disabled={!rows.length || pending}
        onClick={() => { setError(""); setOpen(true); }}>
        <Download aria-hidden="true" /> {pending ? "Preparando…" : "Exportar CSV"} <FeatureBadge feature="FLX-05" />
      </Button>
      <CollapsibleTrigger asChild>
        <Button variant="ghost" size="icon" className="size-11" aria-label="Comentar sobre a exportação CSV">
          <MessageSquare aria-hidden="true" />
        </Button>
      </CollapsibleTrigger>
    </div>
    {error && <p role="alert" className="mt-2 max-w-sm text-sm text-destructive">{error}</p>}
    <CollapsibleContent className="pt-2"><BetaCommentForm feature="FLX-05" /></CollapsibleContent>
    <ConfirmDialog open={open} onOpenChange={setOpen} returnFocus={trigger} destructive={false}
      title="Exportar CSV?" confirmLabel="Baixar CSV" onConfirm={download}
      description={<>
        {label} · {rows.length === 1 ? "1 movimentação" : `${rows.length} movimentações`}
        {!hidden && <> · Saldo de <FinancialAmount cents={statementBalance(rows)} /></>}
        {"\n\n"}O arquivo contém os valores reais mesmo com “Ocultar valores” ativado.
      </>} />
  </Collapsible>;
}
