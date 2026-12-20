import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

async function signOut() {
  "use server";
  const supabase = await createClient();
  const { error } = await supabase.auth.signOut({ scope: "local" });
  redirect(error ? "/?erro=saida" : "/login");
}

async function PersonalSpace({ searchParams }: PageProps<"/">) {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) redirect("/login");
  const params = await searchParams;

  return (
    <main className="account-card">
      <p className="brand">Fluxo</p>
      <h1>Seu espaço pessoal</h1>
      <p className="account-detail">{data.user.email}</p>
      <form action={signOut}><button className="secondary">Sair da conta</button></form>
      {params.erro === "saida" && <p role="alert">Não foi possível sair. Tente novamente.</p>}
    </main>
  );
}

export default function Home(props: PageProps<"/">) {
  return <Suspense fallback={<main className="account-card">Abrindo seu espaço…</main>}>
    <PersonalSpace {...props} />
  </Suspense>;
}
