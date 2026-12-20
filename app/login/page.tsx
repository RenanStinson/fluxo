import { Suspense } from "react";
import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <main className="account-card">
      <p className="brand">Fluxo</p>
      <Suspense fallback={<p>Carregando formulário…</p>}><LoginForm /></Suspense>
    </main>
  );
}
