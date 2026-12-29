import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BetaCommentForm } from "@/components/personal/beta-comment-form";
import { PageReveal } from "@/components/personal/page-content";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import type { CommentFeature } from "@/lib/beta/model";

export function ForecastPage({ feature, children, month }: { feature: CommentFeature; children: ReactNode; month?: string }) {
  return <PageReveal>
    <div className="mx-auto max-w-2xl space-y-4">
      <Button asChild variant="link" className="px-0">
        <Link href={month ? `/dashboard?mes=${month}` : "/dashboard"}><ArrowLeft aria-hidden="true" />Voltar à visão geral</Link>
      </Button>
      {children}
      <Card id="comentarios" className="scroll-mt-6">
        <CardHeader><h2 className="text-lg font-semibold">{feature === "FLX-07" ? "Comentar sobre o fechamento" : "Comentar sobre a previsão"}</h2></CardHeader>
        <CardContent><BetaCommentForm feature={feature} /></CardContent>
      </Card>
    </div>
  </PageReveal>;
}
