/**
 * Cabeçalhos de segurança aplicados a todas as respostas (next.config.ts → headers()).
 *
 * O CSP não usa nonce: um nonce por requisição tornaria todas as páginas dinâmicas e é incompatível
 * com o pré-render parcial (guia "Content Security Policy" do Next.js, seção "Without Nonces").
 */
type Environment = {
  /** Origem do Supabase (NEXT_PUBLIC_SUPABASE_URL): o login no navegador fala direto com o Auth. */
  supabaseUrl?: string;
  /** `next dev` precisa de `unsafe-eval` para reconstruir pilhas de erro. */
  development: boolean;
  /** Deploys de prévia da Vercel carregam a barra de comentários de vercel.live. */
  preview: boolean;
};

// Fotos de perfil do Google, as únicas imagens externas exibidas (ver lib/auth/profile.ts).
const googlePhotos = ["https://lh3.googleusercontent.com", "https://lh4.googleusercontent.com",
  "https://lh5.googleusercontent.com", "https://lh6.googleusercontent.com"];

function origin(url: string | undefined) {
  if (!url) return [];
  const parsed = URL.parse(url);
  return parsed?.protocol === "https:" || parsed?.protocol === "http:" ? [parsed.origin] : [];
}

export function contentSecurityPolicy({ supabaseUrl, development, preview }: Environment) {
  const vercelLive = preview ? ["https://vercel.live"] : [];
  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    "script-src": ["'self'", "'unsafe-inline'", ...(development ? ["'unsafe-eval'"] : []), ...vercelLive],
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": ["'self'", "blob:", "data:", ...googlePhotos, ...vercelLive],
    "font-src": ["'self'", ...vercelLive],
    "connect-src": ["'self'", ...origin(supabaseUrl), ...vercelLive],
    "frame-src": vercelLive.length ? vercelLive : ["'none'"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'none'"],
  };
  const policy = Object.entries(directives).map(([name, values]) => `${name} ${values.join(" ")}`);
  if (!development) policy.push("upgrade-insecure-requests");
  return policy.join("; ");
}

export function securityHeaders(environment: Environment) {
  return [
    { key: "Content-Security-Policy", value: contentSecurityPolicy(environment) },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()" },
    { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
    ...(environment.development ? [] : [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }]),
  ];
}
