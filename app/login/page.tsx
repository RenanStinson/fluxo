import Link from "next/link";
import { Suspense } from "react";
import { FlowArtwork, FlowMark } from "@/components/personal/flow-mark";
import { Card, CardContent } from "@/components/ui/card";
import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <main className="login-view">
      <Card className="login-sheet">
        <div className="login-cover">
          <FlowArtwork />
          <Link href="/" className="fluxo-brand" aria-label="Fluxo, voltar ao início"><FlowMark />Fluxo</Link>
          <p>Seu mês,<br /><em>no seu ritmo.</em></p>
        </div>
        <CardContent className="login-fields">
          <Suspense fallback={<p role="status">Carregando formulário…</p>}><LoginForm /></Suspense>
        </CardContent>
      </Card>
    </main>
  );
}
