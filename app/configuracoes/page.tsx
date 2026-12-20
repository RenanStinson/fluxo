import { Suspense } from "react";
import { redirect } from "next/navigation";
import { UserRound } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { AppearanceSettings } from "@/components/personal/appearance-settings";
import { BackgroundSettings } from "@/components/personal/background-settings";
import { CategorySettings } from "@/components/personal/category-settings";
import { EntryTypeSettings } from "@/components/personal/entry-type-settings";
import { WorkspaceFrame } from "@/components/personal/workspace-frame";
import { readAccountProfile } from "@/lib/auth/profile";
import { requireCurrentUser } from "@/lib/auth/session";
import { personalWorkspace, readAppearance, readCategories, readEntryTypes } from "@/lib/personal/data";

const sections = [
  { id: "perfil", title: "Perfil do usuário" },
  { id: "aparencia", title: "Aparência" },
  { id: "categorias", title: "Categorias" },
  { id: "tipos-de-lancamento", title: "Tipos de lançamento" },
  { id: "conta-e-seguranca", title: "Conta e segurança" },
  { id: "sair", title: "Sair" },
] as const;

async function signOut() {
  "use server";
  const { supabase } = await requireCurrentUser();
  const { error } = await supabase.auth.signOut({ scope: "local" });
  redirect(error ? "/configuracoes?erro=saida#sair" : "/login");
}

async function Settings({ searchParams }: PageProps<"/configuracoes">) {
  const workspace = await personalWorkspace();
  const [appearance, categories, types, params] = await Promise.all([
    readAppearance(workspace), readCategories(workspace), readEntryTypes(workspace), searchParams,
  ]);
  const profile = readAccountProfile(workspace.user);
  return <WorkspaceFrame appearance={appearance} section="settings">
    <nav aria-label="Seções de configurações" className="flex flex-wrap gap-2">
      {sections.map(({ id, title }) => <Button key={id} asChild variant="outline" size="sm">
        <a href={`#${id}`}>{title}</a>
      </Button>)}
    </nav>
    <div className="grid items-start gap-5 lg:grid-cols-2">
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
          <form action={signOut}><Button type="submit" variant="outline">Sair da conta</Button></form>
          {params.erro === "saida" && <Alert variant="destructive"><AlertDescription>Não foi possível sair. Tente novamente.</AlertDescription></Alert>}
        </CardContent>
      </Card>
    </div>
  </WorkspaceFrame>;
}

export default function Preferences(props: PageProps<"/configuracoes">) {
  return <Suspense fallback={<main className="mx-auto p-8">Carregando configurações…</main>}>
    <Settings {...props} />
  </Suspense>;
}
