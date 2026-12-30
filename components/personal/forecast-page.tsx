import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BetaCommentForm } from "@/components/personal/beta-comment-form";
import { PageReveal } from "@/components/personal/page-content";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import type { CommentFeature } from "@/lib/beta/model";

function commentTitle(feature: CommentFeature) {
  if (feature === "FLX-13") return "Comentar sobre as metas de reserva";
  if (feature === "FLX-07") return "Comentar sobre o fechamento";
  return "Comentar sobre a previsão";
}

export function ForecastPage({ feature, children, month }: { feature: CommentFeature; children: ReactNode; month?: string }) {
  return <PageReveal>
    <div className="forecast-view mx-auto max-w-3xl space-y-4 sm:space-y-5">
      <Button asChild variant="link" className="min-h-11 px-0">
        <Link href={month ? `/dashboard?mes=${month}` : "/dashboard"}><ArrowLeft aria-hidden="true" />Voltar à visão geral</Link>
      </Button>
      {children}
      <Card id="comentarios" className="scroll-mt-6">
        <CardHeader><h2 className="text-lg font-semibold">{commentTitle(feature)}</h2></CardHeader>
        <CardContent><BetaCommentForm feature={feature} /></CardContent>
      </Card>
    </div>
  </PageReveal>;
}
