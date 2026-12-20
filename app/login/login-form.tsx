"use client";

import { useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";

export function LoginForm() {
  const params = useSearchParams();
  const [register, setRegister] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(params.get("erro") === "callback"
    ? "O link expirou ou foi cancelado. Entre novamente." : "");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const credentials = {
      email: String(form.get("email")).trim(),
      password: String(form.get("password")),
    };
    setBusy(true);
    setMessage("");
    try {
      const { auth } = createClient();
      const { data, error } = register
        ? await auth.signUp({ ...credentials, options: { emailRedirectTo: window.location.origin + "/auth/callback" } })
        : await auth.signInWithPassword(credentials);
      if (error) {
        setMessage(register ? "Não foi possível criar a conta. Verifique os dados e tente novamente."
          : "Confira o e-mail, a senha e a confirmação do cadastro.");
      } else if (data.session) {
        window.location.replace("/dashboard");
      } else {
        setMessage("Confira seu e-mail e abra o link de confirmação neste navegador.");
      }
    } catch {
      setMessage("Não foi possível conectar. Tente novamente.");
    } finally {
      setBusy(false);
    }
  }

  async function google() {
    setBusy(true);
    setMessage("");
    try {
      const settings = await fetch(process.env.NEXT_PUBLIC_SUPABASE_URL + "/auth/v1/settings", {
        headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY! },
      });
      if (!settings.ok) throw new Error();
      if (!(await settings.json()).external?.google) {
        setMessage("O login com Google ainda está indisponível. Use seu e-mail.");
        return;
      }
      const { error } = await createClient().auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: window.location.origin + "/auth/callback",
          scopes: "openid email profile",
        },
      });
      if (error) throw error;
    } catch {
      setMessage("Não foi possível iniciar o login com Google.");
    } finally {
      setBusy(false);
    }
  }

  return <div className="space-y-4">
    <h1 className="text-2xl font-semibold tracking-tight">{register ? "Criar conta pessoal" : "Entrar no Fluxo"}</h1>
    <Button type="button" className="w-full" variant="outline" onClick={google} disabled={busy}>Continuar com Google</Button>
    <form onSubmit={submit} className="space-y-3">
      <div className="space-y-1.5">
        <Label htmlFor="email">E-mail</Label>
        <Input id="email" type="email" name="email" autoComplete="email" required />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="password">Senha</Label>
        <Input id="password" type="password" name="password" autoComplete={register ? "new-password" : "current-password"}
          minLength={register ? 8 : undefined} aria-describedby={register ? "password-hint" : undefined} required />
        {register && <p id="password-hint" className="text-sm text-muted-foreground">Use pelo menos 8 caracteres.</p>}
      </div>
      <Button className="w-full" type="submit" disabled={busy}>{register ? "Criar conta" : "Entrar"}</Button>
    </form>
    <Button className="w-full" type="button" variant="link" disabled={busy} onClick={() => { setRegister(!register); setMessage(""); }}>
      {register ? "Já tenho uma conta" : "Criar uma conta pessoal"}
    </Button>
    <div aria-live="polite">{message && <Alert><AlertDescription>{message}</AlertDescription></Alert>}</div>
  </div>;
}
