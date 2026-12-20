import Link from "next/link";
import { ArrowRight, ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EntryForm } from "@/components/personal/entry-form";
import { PageReveal } from "@/components/personal/page-content";
import { personalWorkspace, readCategories, readEntryTypes } from "@/lib/personal/data";
import { currentFinancialDate, formatCompetence, selectedMonth } from "@/lib/personal/period";

export default async function NewEntryPage({ searchParams }: PageProps<"/lancamentos/novo">) {
  const workspace = await personalWorkspace();
  const month = selectedMonth((await searchParams).mes, currentFinancialDate());
  const [categories, types] = await Promise.all([readCategories(workspace), readEntryTypes(workspace)]);

  return <PageReveal>
    <section aria-labelledby="novo-titulo" className="mx-auto w-full max-w-xl space-y-5">
      <div className="flex items-center gap-3 px-1">
        <Button asChild variant="outline" size="icon" className="size-11 shrink-0 bg-card/90 shadow-sm">
          <Link href={`/dashboard?mes=${month}`} aria-label="Voltar ao início"><ChevronLeft aria-hidden="true" /></Link>
        </Button>
        <div className="min-w-0">
          <h2 id="novo-titulo" className="font-semibold">Registrar receita ou despesa</h2>
          <p className="text-sm text-muted-foreground">
            A competência começa em <span className="capitalize">{formatCompetence(month)}</span>, o mês em consulta.
          </p>
        </div>
      </div>
      <EntryForm categories={categories} types={types} month={month} hero />
      <div className="flex justify-center">
        <Button asChild variant="ghost" size="sm" className="h-10">
          <Link href={`/extrato?mes=${month}`}>Ver extrato do mês <ArrowRight aria-hidden="true" /></Link>
        </Button>
      </div>
    </section>
  </PageReveal>;
}
