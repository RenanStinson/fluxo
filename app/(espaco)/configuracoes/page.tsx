import { redirect } from "next/navigation";
import { UserRound, Palette, Shapes, Tags, ListFilter, ShieldCheck, LogOut } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { BetaCommentForm } from "@/components/personal/beta-comment-form";
import { FeatureBadge } from "@/components/feature-badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { AppearanceSettings } from "@/components/personal/appearance-settings";
import { BackgroundSettings } from "@/components/personal/background-settings";
import { CategorySettings } from "@/components/personal/category-settings";
import { ClassificationSettings } from "@/components/personal/classification-settings";
import { EntryTypeSettings } from "@/components/personal/entry-type-settings";
import { PageReveal } from "@/components/personal/page-content";
import { PendingButton } from "@/components/personal/pending-button";
import { readAccountProfile } from "@/lib/auth/profile";
import { requireCurrentUser } from "@/lib/auth/session";
import { readCommentHistory } from "@/lib/beta/data";
import { featureTitle, releasedFeature } from "@/lib/beta/model";
import { personalWorkspace, readCategories, readEntryTypes, readRules } from "@/lib/personal/data";

const sections = [
  { id: "perfil", title: "Perfil do usuário", icon: UserRound },
  { id: "aparencia", title: "Aparência", icon: Palette },
  { id: "categorias", title: "Categorias", icon: Shapes },
  { id: "tipos-de-lancamento", title: "Tipos de lançamento", icon: Tags },
  { id: "regras", title: "Regras de classificação", icon: ListFilter },
  { id: "conta-e-seguranca", title: "Conta e segurança", icon: ShieldCheck },
  { id: "sair", title: "Sair", icon: LogOut },
] as const;

async function signOut() {
  "use server";
  const { supabase } = await requireCurrentUser();
  const { error } = await supabase.auth.signOut({ scope: "local" });
  redirect(error ? "/configuracoes?erro=saida#sair" : "/login");
}

export default async function SettingsPage({ searchParams }: PageProps<"/configuracoes">) {
  const workspace = await personalWorkspace();
  const [categories, types, params, history, rules] = await Promise.all([
    readCategories(workspace), readEntryTypes(workspace), searchParams, readCommentHistory(workspace),
    releasedFeature("FLX-10") ? readRules(workspace) : undefined,
  ]);
  const feedback = releasedFeature("FLX-01");
  const profile = readAccountProfile(workspace.user);
  return <PageReveal>
    <div className="settings-layout">
    <nav aria-label="Seções de configurações" className="settings-links">
      {sections.filter(section => section.id !== "regras" || rules).map(({ id, title, icon: Icon }) => <Button key={id} asChild variant="ghost" size="sm">
        <a href={`#${id}`}><Icon aria-hidden="true" />{title}</a>
      </Button>)}
    </nav>
    <div className="settings-panels flex min-w-0 flex-col gap-5">
      <Card id="perfil" className="scroll-mt-4" role="region" aria-labelledby="perfil-titulo">
        <CardHeader><h2 id="perfil-titulo" className="text-lg font-semibold">Perfil do usuário</h2></CardHeader>
        <CardContent className="flex flex-wrap items-start gap-4">
          <Avatar className="size-16 border">
            {profile.photo && <AvatarImage src={profile.photo} alt="Foto do perfil" referrerPolicy="no-referrer" />}
            <AvatarFallback aria-hidden="true" className="text-lg font-semibold">
              {profile.initials || <UserRound className="size-6" />}
            </AvatarFallback>
          </Avatar>
          <dl className="min-w-0 flex-1 space-y-2">
            <div><dt className="text-sm text-muted-foreground">Nome</dt>
              <dd className="break-words font-medium">{profile.name ?? "Não informado"}</dd></div>
            <div><dt className="text-sm text-muted-foreground">E-mail</dt>
              <dd className="break-words font-medium">{profile.email ?? "Não informado"}</dd></div>
          </dl>
        </CardContent>
      </Card>
      <Card id="aparencia" className="scroll-mt-4" role="region" aria-labelledby="aparencia-titulo">
        <CardHeader><h2 id="aparencia-titulo" className="text-lg font-semibold">Aparência</h2></CardHeader>
        <CardContent className="space-y-6">
          <AppearanceSettings />
          <div className="border-t pt-5"><BackgroundSettings /></div>
        </CardContent>
      </Card>
      <CategorySettings categories={categories} />
      <EntryTypeSettings types={types} />
      {rules && <ClassificationSettings key={workspace.user.id} book={{ owner: workspace.user.id, rules }}
        types={types} categories={categories} />}
      {(feedback || history.historyError || history.comments.length > 0) && <Card id="comentarios" className="scroll-mt-4 lg:col-span-2">
        <CardHeader><h2 className="text-lg font-semibold">
          {feedback ? <>{feedback.title} <FeatureBadge feature={feedback.id} /></> : "Meus comentários"}
        </h2></CardHeader>
        <CardContent className="flex flex-col items-start gap-4">
          {feedback && <div className="w-full max-w-2xl"><BetaCommentForm feature={feedback.id} /></div>}
          {history.historyError && <Alert variant="destructive"><AlertDescription>
            Não foi possível carregar seus comentários. Atualize a página para tentar de novo.
          </AlertDescription></Alert>}
          {history.comments.length > 0 && <details className="w-full">
            <summary className="cursor-pointer rounded-sm font-medium focus-visible:outline-2 focus-visible:outline-ring">
              Meus últimos comentários
            </summary>
            <ul className="divide-y">
              {history.comments.map((comment) => <li key={comment.id} className="flex flex-col gap-1 py-3">
                <p className="text-sm text-muted-foreground">{featureTitle(comment.feature_id) ?? comment.feature_id} · <time dateTime={comment.created_at}>
                  {new Date(comment.created_at).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" })}
                </time></p>
                <p className="whitespace-pre-wrap wrap-anywhere">{comment.body}</p>
              </li>)}
            </ul>
          </details>}
        </CardContent>
      </Card>}
      <Card id="conta-e-seguranca" className="scroll-mt-4" role="region" aria-labelledby="conta-titulo">
        <CardHeader><h2 id="conta-titulo" className="text-lg font-semibold">Conta e segurança</h2></CardHeader>
        <CardContent>
          <dl className="space-y-3">
            <div><dt className="text-sm text-muted-foreground">Métodos de acesso vinculados</dt>
              <dd className="font-medium">{profile.methods || "Indisponíveis"}</dd></div>
            <div><dt className="text-sm text-muted-foreground">Verificação do e-mail</dt>
              <dd className="font-medium">{profile.email ? (profile.emailVerified ? "E-mail verificado" : "Verificação pendente") : "E-mail não informado"}</dd></div>
          </dl>
        </CardContent>
      </Card>
      <Card id="sair" className="scroll-mt-4" role="region" aria-labelledby="sair-titulo">
        <CardHeader><h2 id="sair-titulo" className="text-lg font-semibold">Sair</h2></CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">Encerre a sessão neste dispositivo.</p>
          <form action={signOut}><PendingButton variant="outline" pendingLabel="Saindo…">Sair da conta</PendingButton></form>
          {params.erro === "saida" && <Alert variant="destructive"><AlertDescription>Não foi possível sair. Tente novamente.</AlertDescription></Alert>}
        </CardContent>
      </Card>
    </div>
    </div>
  </PageReveal>;
}
