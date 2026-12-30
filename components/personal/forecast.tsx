import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { FeatureBadge } from "@/components/feature-badge";
import { Button } from "@/components/ui/button";
import { horizons } from "@/lib/personal/commitments";
import { formatCompetence } from "@/lib/personal/period";
import { statementHref } from "@/lib/personal/statement";
import { FinancialAmount } from "./period-entries";

export function ForecastHeader({ feature, title, path, horizon, hidden, children }: {
  feature: "FLX-02" | "FLX-03";
  title: string;
  path: "/dashboard/compromissos" | "/dashboard/projecao";
  horizon: string;
  hidden: boolean;
  children: ReactNode;
}) {
  return <header className="forecast-intro flex flex-col gap-3">
    <h1 className="text-2xl font-semibold">{title} <FeatureBadge feature={feature} /></h1>
    <p className="text-sm text-muted-foreground">{children}</p>
    {hidden && <p className="text-sm">Valores ocultos. Para exibi-los, use o Dashboard.</p>}
    <nav className="grid w-full grid-cols-3 gap-1 rounded-2xl border bg-card p-1" aria-label="Período da previsão">
      {horizons.map(value => <Button asChild key={value} variant={horizon === value ? "default" : "ghost"} className="min-h-11 px-1">
        <Link href={`${path}?meses=${value}`} prefetch={false}
          aria-current={horizon === value ? "page" : undefined}>{value} meses</Link>
      </Button>)}
    </nav>
    <Button asChild variant="link" className="min-h-11 self-start px-0"><a href="#comentarios">Comentar sobre a previsão</a></Button>
  </header>;
}

export function ForecastItem({ id, month, description, detail, cents, hidden }: {
  id: string;
  month: string;
  description: string;
  detail: ReactNode;
  cents: number;
  hidden: boolean;
}) {
  return <Link href={statementHref(month) + "&ocorrencia=" + id} prefetch={false}
    className="flex flex-wrap items-center gap-2 rounded-md py-3 text-sm hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring">
    <span className="min-w-0 flex-1 basis-44">
      <span className="sr-only">Abrir no Extrato em {formatCompetence(month)}. </span>
      <span className="block wrap-anywhere font-medium">{description}</span>
      <span className="block text-xs text-muted-foreground">{detail}</span>
    </span>
    <span className="ml-auto tabular-nums"><FinancialAmount cents={cents} hidden={hidden} /></span>
    <ChevronRight aria-hidden="true" className="size-4 text-muted-foreground" />
  </Link>;
}
