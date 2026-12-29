import Link from "next/link";
import { ArrowRight, ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ReviewEntry } from "@/components/personal/purchase-review";
import { releasedFeature } from "@/lib/beta/model";
import { dashboardValuesHidden } from "@/lib/personal/dashboard-visibility";
import { EntryForm } from "@/components/personal/entry-form";
import { PageReveal } from "@/components/personal/page-content";
import { personalWorkspace, readCategories, readEntryTypes } from "@/lib/personal/data";
import { currentFinancialDate, formatCompetence, selectedMonth } from "@/lib/personal/period";

export default async function NewEntryPage({ searchParams }: PageProps<"/lancamentos/novo">) {
  const workspace = await personalWorkspace();
  const query = await searchParams;
  const month = selectedMonth(query.mes, currentFinancialDate());
  const reviewing = query.simulacao !== undefined;
  const simulation = typeof query.simulacao === "string" && releasedFeature("FLX-04")
    && !(await dashboardValuesHidden(workspace.user.id)) ? query.simulacao : undefined;
  const [categories, types] = await Promise.all([readCategories(workspace), readEntryTypes(workspace)]);

  return <PageReveal>
    <section aria-labelledby="novo-titulo" className="mx-auto w-full max-w-xl space-y-5">
      <div className="flex items-center gap-3 px-1">
        <Button asChild variant="outline" size="icon" className="size-11 shrink-0 bg-card/90 shadow-sm">
          <Link href={reviewing ? "/dashboard/projecao" : `/dashboard?mes=${month}`} aria-label={reviewing ? "Voltar à projeção" : "Voltar ao início"}><ChevronLeft aria-hidden="true" /></Link>
        </Button>
        <div className="min-w-0">
          <h2 id="novo-titulo" className="font-semibold">{reviewing ? "Novo lançamento" : "Registrar receita ou despesa"}</h2>
          {!reviewing && <p className="text-sm text-muted-foreground">
            A competência começa em <span className="capitalize">{formatCompetence(month)}</span>, o mês em consulta.
          </p>}
        </div>
      </div>
      {reviewing && !simulation ? <p role="status">
        A revisão está indisponível. Confira a privacidade dos valores no Dashboard e refaça a simulação.
      </p>
        : simulation ? <ReviewEntry key={simulation} id={simulation} owner={workspace.user.id} categories={categories} types={types} />
        : <EntryForm categories={categories} types={types} month={month} hero />}
      {!reviewing && <div className="flex justify-center">
        <Button asChild variant="ghost" size="sm" className="h-10">
          <Link href={`/extrato?mes=${month}`}>Ver extrato do mês <ArrowRight aria-hidden="true" /></Link>
        </Button>
      </div>}
    </section>
  </PageReveal>;
}
