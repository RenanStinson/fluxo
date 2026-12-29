import Link from "next/link";
import { MessageSquare } from "lucide-react";
import { FeatureBadge } from "@/components/feature-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { formatCompetence } from "@/lib/personal/period";
import { statementFilters, statementHref, type confirmationSummary } from "@/lib/personal/statement";
import { BetaCommentForm } from "./beta-comment-form";
import { FinancialAmount } from "./period-entries";

export function ConfirmationSummary({ summary, month, hidden, statement, year, pendingOnly }: {
  summary: ReturnType<typeof confirmationSummary>;
  month: string;
  hidden: boolean;
  statement?: boolean;
  year?: number;
  pendingOnly?: boolean;
}) {
  const { income, expense, balance, pending } = summary;
  const showAll = pendingOnly || pending === 0;
  const link = statementHref(month, showAll ? undefined : statementFilters({ conferencia: "pendente" }, [], []), year);
  return <Card className="gap-2 bg-card/90 py-3">
    <CardContent className="space-y-3 px-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-medium">Conferência de {year ?? formatCompetence(month)} <FeatureBadge feature="FLX-06" /></h2>
        <Button asChild size="sm" variant="outline" className="min-h-10">
          <Link href={link} prefetch={false}>
            {showAll ? "Ver todas" : `${pending} a conferir`}
          </Link>
        </Button>
      </div>
      <dl className="flex flex-wrap gap-x-7 gap-y-2 text-sm tabular-nums">
        <div><dt className="text-muted-foreground">Recebido</dt><dd><FinancialAmount cents={income} hidden={hidden} /></dd></div>
        <div><dt className="text-muted-foreground">Pago</dt><dd><FinancialAmount cents={expense} hidden={hidden} /></dd></div>
        <div><dt>Saldo confirmado</dt><dd className="font-semibold"><FinancialAmount cents={balance} hidden={hidden} /></dd></div>
      </dl>
      {pending === 0 && summary.confirmed.size > 0 && <p className="text-sm text-positive">Tudo conferido.</p>}
      {statement && <Collapsible>
        <div className="flex flex-wrap items-center justify-between gap-1">
          <p className="text-xs text-muted-foreground">Totais do período antes dos filtros.</p>
          <CollapsibleTrigger asChild>
            <Button variant="ghost" size="sm" className="min-h-10"><MessageSquare aria-hidden="true" /> Comentar</Button>
          </CollapsibleTrigger>
        </div>
        <CollapsibleContent className="pt-2"><BetaCommentForm feature="FLX-06" /></CollapsibleContent>
      </Collapsible>}
    </CardContent>
  </Card>;
}
