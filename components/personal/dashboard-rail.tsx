"use client";

import { useEffect, useState } from "react";
import { ChartColumn, ChartPie, LayoutGrid, ListChecks, ReceiptText, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

export const dashboardSections: { id: string; label: string; icon: LucideIcon }[] = [
  { id: "indicadores", label: "Indicadores do mês", icon: LayoutGrid },
  { id: "fluxo", label: "Fluxo dos últimos meses", icon: ChartColumn },
  { id: "ultimos", label: "Últimos lançamentos", icon: ReceiptText },
  { id: "categorias", label: "Despesas por categoria", icon: ChartPie },
  { id: "modalidades", label: "Despesas por modalidade", icon: ListChecks },
];

/** Vertical shortcuts to the dashboard sections, highlighting the one in view. Shown on wide screens. */
export function DashboardRail() {
  const [active, setActive] = useState(dashboardSections[0].id);

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (visible) setActive(visible.target.id);
    }, { rootMargin: "-15% 0px -55% 0px" });
    for (const { id } of dashboardSections) {
      const section = document.getElementById(id);
      if (section) observer.observe(section);
    }
    return () => observer.disconnect();
  }, []);

  return (
    <TooltipProvider delayDuration={150}>
      {/* Sticky at half the viewport height, then shifted up by half its own height: centered while scrolling. */}
      <nav aria-label="Seções do painel" className="sticky top-[50dvh] hidden -translate-y-1/2 self-start justify-self-center xl:block">
        <ul className="dashboard-shortcuts flex flex-col items-center gap-2 rounded-full border bg-card p-1.5">
          {dashboardSections.map(({ id, label, icon: Icon }) => {
            const current = active === id;
            return <li key={id}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button asChild size="icon" variant={current ? "default" : "outline"}
                    className={`size-10 ${current ? "" : "border-transparent bg-transparent text-muted-foreground shadow-none hover:text-foreground"}`}>
                    <a href={`#${id}`} aria-label={label} aria-current={current ? "location" : undefined}><Icon aria-hidden="true" /></a>
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="right">{label}</TooltipContent>
              </Tooltip>
            </li>;
          })}
        </ul>
      </nav>
    </TooltipProvider>
  );
}
