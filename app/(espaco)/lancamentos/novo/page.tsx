import Link from "next/link";
import { ArrowRight, ChevronLeft, CalendarRange, ReceiptText } from "lucide-react";
import { FlowArtwork } from "@/components/personal/flow-mark";
import { Button } from "@/components/ui/button";
import { ReviewEntry } from "@/components/personal/purchase-review";
import { releasedFeature } from "@/lib/beta/model";
import { dashboardValuesHidden } from "@/lib/personal/dashboard-visibility";
import { TemplateLauncher } from "@/components/personal/template-launcher";
import { EntryForm } from "@/components/personal/entry-form";
import { PageReveal } from "@/components/personal/page-content";
import { personalWorkspace, readCategories, readEntryTemplates, readEntryTypes, readRules } from "@/lib/personal/data";
import { currentFinancialDate, formatCompetence, selectedMonth } from "@/lib/personal/period";

export default async function NewEntryPage({ searchParams }: PageProps<"/lancamentos/novo">) {
  const workspace = await personalWorkspace();
  const query = await searchParams;
  const month = selectedMonth(query.mes, currentFinancialDate());
  const reviewing = query.simulacao !== undefined;
  const simulation = typeof query.simulacao === "string" && releasedFeature("FLX-04")
    && !(await dashboardValuesHidden(workspace.user.id)) ? query.simulacao : undefined;
  const [categories, types, templates, rules] = await Promise.all([
    readCategories(workspace), readEntryTypes(workspace),
    !reviewing && releasedFeature("FLX-08") ? readEntryTemplates(workspace) : undefined,
    !reviewing && releasedFeature("FLX-10") ? readRules(workspace) : undefined,
  ]);

  const ruleBook = rules && { owner: workspace.user.id, rules };
  return <PageReveal>
    <section aria-labelledby="novo-titulo" className="entry-workspace">
      <header className="entry-intro">
        <FlowArtwork />
        <Button asChild variant="outline" size="icon" className="size-11 shrink-0 bg-card text-foreground shadow-sm">
          <Link href={reviewing ? "/dashboard/projecao" : `/dashboard?mes=${month}`} aria-label={reviewing ? "Voltar à projeção" : "Voltar ao início"}><ChevronLeft aria-hidden="true" /></Link>
        </Button>
        <div className="min-w-0">
          <h2 id="novo-titulo" className="font-semibold">{reviewing ? "Novo lançamento" : "Registrar receita ou despesa"}</h2>
          {!reviewing && <p className="text-sm text-muted-foreground">
            Mês em consulta: <span className="font-medium">{formatCompetence(month)}</span>.
          </p>}
        </div>
        {!reviewing && <div className="entry-guide">
          <CalendarRange aria-hidden="true" />
          <h3>Quando registrar?</h3>
          <p>Em uma despesa parcelada, escolha o mês da primeira parcela. Em um lançamento recorrente, escolha o mês de início.</p>
          <Button asChild variant="outline">
            <Link href={`/extrato?mes=${month}`}><ReceiptText aria-hidden="true" />Ver extrato do mês</Link>
          </Button>
        </div>}
      </header>
      <div className="entry-panel">
      {reviewing && !simulation ? <p role="status">
        A revisão está indisponível. Confira a privacidade dos valores no Dashboard e refaça a simulação.
      </p>
        : simulation ? <ReviewEntry key={simulation} id={simulation} owner={workspace.user.id} categories={categories} types={types} />
        : templates ? <TemplateLauncher key={workspace.user.id} owner={workspace.user.id} templates={templates} ruleBook={ruleBook}
          categories={categories} types={types} month={month} />
        : <EntryForm key={workspace.user.id} ruleBook={ruleBook} categories={categories} types={types} month={month} hero />}
      {!reviewing && <div className="flex justify-center lg:hidden">
        <Button asChild variant="ghost" size="sm" className="h-10">
          <Link href={`/extrato?mes=${month}`}>Ver extrato do mês <ArrowRight aria-hidden="true" /></Link>
        </Button>
      </div>}
      </div>
    </section>
  </PageReveal>;
}
