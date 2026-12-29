import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { redirect } from "next/navigation";
import { BetaCommentForm } from "@/components/personal/beta-comment-form";
import { FutureCommitments } from "@/components/personal/future-commitments";
import { PageReveal } from "@/components/personal/page-content";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { releasedFeature } from "@/lib/beta/model";
import { personalWorkspace } from "@/lib/personal/data";

export default async function CommitmentsPage({ searchParams }: PageProps<"/dashboard/compromissos">) {
  const workspace = await personalWorkspace();
  const feature = releasedFeature("FLX-02");
  if (!feature) redirect("/dashboard");

  return <PageReveal>
    <div className="mx-auto max-w-2xl space-y-4">
      <Button asChild variant="link" className="px-0">
        <Link href="/dashboard"><ArrowLeft aria-hidden="true" />Voltar à visão geral</Link>
      </Button>
      <FutureCommitments title={feature.title} workspace={workspace} requested={(await searchParams).meses} />
      <Card id="comentarios" className="scroll-mt-6">
        <CardHeader><h2 className="text-lg font-semibold">Comentar sobre a previsão</h2></CardHeader>
        <CardContent><BetaCommentForm feature={feature.id} /></CardContent>
      </Card>
    </div>
  </PageReveal>;
}
