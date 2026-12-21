import { z } from "zod";

// Validação do formulário de login no navegador, antes de chamar o Supabase Auth, que continua
// sendo quem decide se as credenciais valem.

const email = z.string({ error: "Informe seu e-mail." }).trim().min(1, "Informe seu e-mail.")
  .pipe(z.email({ error: "Informe um e-mail válido, como nome@exemplo.com." }));

export const signInInput = z.object({
  email,
  password: z.string({ error: "Informe sua senha." }).min(1, "Informe sua senha."),
});

export const signUpInput = z.object({
  email,
  password: z.string({ error: "Crie uma senha." }).min(8, "Use pelo menos 8 caracteres.")
    .max(72, "Use no máximo 72 caracteres."),
});
