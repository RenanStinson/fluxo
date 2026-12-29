import Link from "next/link";
import { notFound } from "next/navigation";
import { FeatureBadge } from "@/components/feature-badge";
import { BetaCommentForm } from "@/components/personal/beta-comment-form";
import { PageReveal } from "@/components/personal/page-content";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { authorizedPilot } from "@/lib/beta/data";
import { personalWorkspace } from "@/lib/personal/data";

export default async function PilotPage({ params }: PageProps<"/configuracoes/beta/[recurso]">) {
  const workspace = await personalWorkspace();
  const pilot = await authorizedPilot(workspace, (await params).recurso);
  if (!pilot) notFound();

  return <PageReveal>
    <Card className="mx-auto max-w-2xl">
      <CardHeader>
        <h2 className="text-lg font-semibold">{pilot.title} <FeatureBadge feature={pilot.id} /></h2>
        <CardDescription>
          Este recurso está em teste. A equipe do Fluxo pode ler seu comentário, vinculado à sua conta e ao recurso {pilot.id}.
          Por enquanto, o envio aceita apenas texto e a equipe não responde pelo app.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <BetaCommentForm feature={pilot.id} />
        <Button variant="outline" asChild className="self-start">
          <Link href="/configuracoes#pilotos">Voltar às configurações</Link>
        </Button>
      </CardContent>
    </Card>
  </PageReveal>;
}
