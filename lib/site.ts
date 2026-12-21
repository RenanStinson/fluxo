/**
 * Endereço público do site, base das URLs absolutas dos metadados (Open Graph exige URL absoluta).
 * Na Vercel, a produção usa o domínio de produção e as prévias usam o próprio endereço.
 */
export function siteUrl(environment: Record<string, string | undefined> = process.env) {
  const host = environment.VERCEL_ENV === "production"
    ? environment.VERCEL_PROJECT_PRODUCTION_URL
    : environment.VERCEL_URL;
  return new URL(host ? `https://${host}` : "http://localhost:3000");
}

export const siteName = "Fluxo";
export const siteDescription =
  "Registre receitas e despesas, acompanhe recorrências e parcelas e veja o saldo de cada mês num espaço só seu.";
