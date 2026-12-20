import { Suspense } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <main className="m-auto w-full max-w-md p-4">
      <Card>
        <CardHeader><p className="text-sm font-semibold tracking-widest text-primary">FLUXO</p></CardHeader>
        <CardContent><Suspense fallback={<p>Carregando formulário…</p>}><LoginForm /></Suspense></CardContent>
      </Card>
    </main>
  );
}
