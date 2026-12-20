import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { EntryForm } from "@/components/personal/entry-form";
import { PageReveal } from "@/components/personal/page-content";
import { personalWorkspace, readCategories, readEntryTypes } from "@/lib/personal/data";
import { currentFinancialDate, formatCompetence, selectedMonth } from "@/lib/personal/period";

export default async function NewEntryPage({ searchParams }: PageProps<"/lancamentos/novo">) {
  const workspace = await personalWorkspace();
  const month = selectedMonth((await searchParams).mes, currentFinancialDate());
  const [categories, types] = await Promise.all([readCategories(workspace), readEntryTypes(workspace)]);

  return <PageReveal>
    <Card className="mx-auto w-full max-w-xl">
      <CardHeader className="gap-1">
        <h2 className="text-lg font-semibold">Registrar receita ou despesa</h2>
        <p className="text-sm text-muted-foreground">
          A competência começa em <span className="capitalize">{formatCompetence(month)}</span>, o mês em consulta.
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <EntryForm categories={categories} types={types} month={month} />
        <div className="flex flex-wrap gap-2 border-t pt-4">
          <Button asChild variant="outline" size="sm">
            <Link href={`/extrato?mes=${month}`}>Ver extrato do mês <ArrowRight aria-hidden="true" /></Link>
          </Button>
          <Button asChild variant="ghost" size="sm"><Link href={`/dashboard?mes=${month}`}>Voltar ao início</Link></Button>
        </div>
      </CardContent>
    </Card>
  </PageReveal>;
}
