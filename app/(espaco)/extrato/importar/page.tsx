import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { z } from "zod";
import { FeatureBadge } from "@/components/feature-badge";
import { BetaCommentForm } from "@/components/personal/beta-comment-form";
import { CsvHistory, ImportWizard } from "@/components/personal/csv-import";
import { PageReveal } from "@/components/personal/page-content";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { releasedFeature } from "@/lib/beta/model";
import type { CsvBatch } from "@/lib/personal/csv-review";
import { dashboardValuesHidden } from "@/lib/personal/dashboard-visibility";
import { personalWorkspace } from "@/lib/personal/data";
import { currentFinancialDate, selectedMonth } from "@/lib/personal/period";
import { statementHref } from "@/lib/personal/statement";

export default async function CsvImportPage({ searchParams }: PageProps<"/extrato/importar">) {
  const { user, supabase } = await personalWorkspace();
  const query = await searchParams;
  const ofx = query.formato === "ofx";
  const feature = releasedFeature(ofx ? "FLX-11" : "FLX-09");
  if (!feature || !releasedFeature("FLX-09") || !releasedFeature("FLX-06")) redirect("/extrato");
  const month = selectedMonth(query.mes, currentFinancialDate());
  const page = z.coerce.number().int().min(1).max(100000).catch(1).parse(query.pagina);
  const offset = (page - 1) * 10;
  const [hidden, { data, error }] = await Promise.all([
    dashboardValuesHidden(user.id),
    supabase.from("personal_csv_batches").select("id, created_at, first_month, last_month, added, linked, skipped")
      .eq("user_id", user.id).order("created_at", { ascending: false }).order("id")
      .range(offset, offset + 10).returns<CsvBatch[]>(),
  ]);
  if (error) throw new Error("Não foi possível carregar as importações.");
  const link = (number: number) => `/extrato/importar?mes=${month}${ofx ? "&formato=ofx" : ""}&pagina=${number}#historico`;

  return <PageReveal>
    <section className="import-panel mx-auto flex w-full max-w-3xl flex-col gap-4">
      <Button asChild variant="link" className="min-h-11 self-start px-0">
        <Link href={statementHref(month)}><ChevronLeft aria-hidden="true" /> Voltar ao Extrato</Link>
      </Button>
      <h2 className="text-2xl font-semibold">{feature.title} <FeatureBadge feature={feature.id} /></h2>
      <ImportWizard key={user.id + feature.id} owner={user.id} hidden={hidden} ofx={ofx} />
      <section id="historico" className="flex scroll-mt-16 flex-col gap-3">
        <h3 className="text-lg font-medium">Histórico de importações</h3>
        <CsvHistory key={user.id + page} owner={user.id} batches={data.slice(0, 10)} />
        <div className="flex flex-wrap gap-2">
          {page > 1 && <Button asChild variant="outline"><Link href={link(page - 1)}>Anteriores</Link></Button>}
          {data.length > 10 && <Button asChild variant="outline"><Link href={link(page + 1)}>Próximos lotes</Link></Button>}
        </div>
      </section>
      <Card>
        <CardHeader><h3 className="font-medium">Comentar sobre a importação</h3></CardHeader>
        <CardContent><BetaCommentForm feature={feature.id} /></CardContent>
      </Card>
    </section>
  </PageReveal>;
}
