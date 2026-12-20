"use client";

import { useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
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
        window.location.replace("/");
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
        provider: "google", options: { redirectTo: window.location.origin + "/auth/callback" },
      });
      if (error) throw error;
    } catch {
      setMessage("Não foi possível iniciar o login com Google.");
    } finally {
      setBusy(false);
    }
  }

  return <>
    <h1>{register ? "Criar conta pessoal" : "Entrar no Fluxo"}</h1>
    <form onSubmit={submit}>
      <label>E-mail<input type="email" name="email" autoComplete="email" required /></label>
      <label>Senha<input type="password" name="password"
        autoComplete={register ? "new-password" : "current-password"} minLength={register ? 8 : undefined} required /></label>
      {register && <small>Use pelo menos 8 caracteres.</small>}
      <button className="primary" disabled={busy}>{register ? "Criar conta" : "Entrar"}</button>
    </form>
    <button className="secondary" onClick={google} disabled={busy}>Continuar com Google</button>
    <button className="switch" disabled={busy} onClick={() => { setRegister(!register); setMessage(""); }}>
      {register ? "Já tenho uma conta" : "Criar uma conta pessoal"}
    </button>
    <p aria-live="polite">{message}</p>
  </>;
}
