"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { signInInput, signUpInput } from "@/lib/auth/credentials";
import { formInput, validateForm, type FieldErrors } from "@/lib/forms";
import { createClient } from "@/lib/supabase/client";

export function LoginForm() {
  const params = useSearchParams();
  const callbackError = params.get("erro") === "callback";
  const register = !callbackError && params.get("modo") === "cadastro";
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(callbackError
    ? "O link expirou ou foi cancelado. Entre novamente." : "");
  const [errors, setErrors] = useState<FieldErrors>({});
  const formRef = useRef<HTMLFormElement>(null);
  const nextFocus = useRef<"email" | "invalid" | null>(null);

  useEffect(() => {
    if (!nextFocus.current) return;
    const selector = nextFocus.current === "email" ? "#email" : "[aria-invalid=true]";
    nextFocus.current = null;
    formRef.current?.querySelector<HTMLElement>(selector)?.focus();
  }, [errors, register]);

  function switchMode() {
    window.history.replaceState(null, "", register ? "/login" : "/login?modo=cadastro");
    nextFocus.current = "email";
    setMessage("");
    setErrors({});
  }

  function field(name: "email" | "password", description?: string) {
    const invalid = Boolean(errors[name]?.length);
    return {
      invalid,
      control: {
        "aria-invalid": invalid || undefined,
        "aria-describedby": [invalid && name + "-error", description].filter(Boolean).join(" ") || undefined,
      },
      error: invalid && <FieldError id={name + "-error"} errors={errors[name]?.map((message) => ({ message }))} />,
    };
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const checked = validateForm(register ? signUpInput : signInInput, formInput(new FormData(event.currentTarget)));
    if (!checked.success) {
      nextFocus.current = "invalid";
      setErrors(checked.fieldErrors);
      setMessage("");
      return;
    }
    setErrors({});
    const credentials = checked.data;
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

  const email = field("email");
  const password = field("password", register ? "password-hint" : undefined);

  return <div className="space-y-4">
    <h1 aria-live="polite" className="text-3xl font-semibold tracking-tight">{register ? "Criar conta pessoal" : "Entrar no Fluxo"}</h1>
    <Button type="button" className="w-full" variant="outline" onClick={google} disabled={busy}><span className="google-letter" aria-hidden="true">G</span>Continuar com Google</Button>
    <form ref={formRef} onSubmit={submit} noValidate
      onChange={(event) => {
        const { name } = event.target as EventTarget & { name?: string };
        if (!name) return;
        if (errors[name]) setErrors((current) => ({ ...current, [name]: undefined }));
      }}>
      <FieldGroup className="gap-4 [&_[data-slot=field]]:gap-2">
        <Field data-invalid={email.invalid || undefined}>
          <FieldLabel htmlFor="email">E-mail</FieldLabel>
          <Input id="email" type="email" name="email" autoComplete="email" required {...email.control} />
          {email.error}
        </Field>
        <Field data-invalid={password.invalid || undefined}>
          <FieldLabel htmlFor="password">Senha</FieldLabel>
          <Input key={register ? "signup" : "login"} id="password" type="password" name="password" autoComplete={register ? "new-password" : "current-password"}
            minLength={register ? 8 : undefined} required {...password.control} />
          {register && <FieldDescription id="password-hint">Use pelo menos 8 caracteres.</FieldDescription>}
          {password.error}
        </Field>
        <Button className="h-12 w-full" type="submit" disabled={busy}>{register ? "Criar conta" : "Entrar"}</Button>
      </FieldGroup>
    </form>
    <Button className="w-full" type="button" variant="link" disabled={busy} onClick={switchMode}>
      {register ? "Já tenho uma conta" : "Criar uma conta pessoal"}
    </Button>
    <div aria-live="polite">{message && <Alert><AlertDescription>{message}</AlertDescription></Alert>}</div>
  </div>;
}
