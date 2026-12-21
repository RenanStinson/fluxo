import assert from "node:assert/strict";
import test from "node:test";
import { contentSecurityPolicy, securityHeaders } from "../lib/security/headers.ts";

const production = { supabaseUrl: "https://projeto.supabase.co/", development: false, preview: false };

function directives(policy) {
  return Object.fromEntries(policy.split("; ").map((item) => {
    const [name, ...values] = item.split(" ");
    return [name, values];
  }));
}

test("o CSP de produção bloqueia molduras, plugins e eval e libera só as origens usadas", () => {
  const policy = directives(contentSecurityPolicy(production));
  assert.deepEqual(policy["frame-ancestors"], ["'none'"]);
  assert.deepEqual(policy["object-src"], ["'none'"]);
  assert.deepEqual(policy["form-action"], ["'self'"]);
  assert.ok(!policy["script-src"].includes("'unsafe-eval'"));
  assert.deepEqual(policy["connect-src"], ["'self'", "https://projeto.supabase.co"]);
  assert.ok(policy["img-src"].includes("https://lh3.googleusercontent.com"));
  assert.ok("upgrade-insecure-requests" in policy);
  assert.ok(!Object.values(policy).flat().includes("https://vercel.live"));
});

test("o desenvolvimento libera eval e não força HTTPS; a prévia libera a barra da Vercel", () => {
  const development = directives(contentSecurityPolicy({ ...production, development: true }));
  assert.ok(development["script-src"].includes("'unsafe-eval'"));
  assert.ok(!("upgrade-insecure-requests" in development));
  const preview = directives(contentSecurityPolicy({ ...production, preview: true }));
  assert.ok(preview["script-src"].includes("https://vercel.live"));
  assert.deepEqual(preview["frame-src"], ["https://vercel.live"]);
});

test("uma URL do Supabase ausente ou inválida não abre conexões externas", () => {
  for (const supabaseUrl of [undefined, "", "javascript:alert(1)", "nada"]) {
    assert.deepEqual(directives(contentSecurityPolicy({ ...production, supabaseUrl }))["connect-src"], ["'self'"]);
  }
});

test("os cabeçalhos incluem proteção contra moldura, sniffing e HSTS só fora do desenvolvimento", () => {
  const names = (environment) => securityHeaders(environment).map(({ key }) => key);
  assert.deepEqual(names(production), [
    "Content-Security-Policy", "X-Frame-Options", "X-Content-Type-Options", "Referrer-Policy",
    "Permissions-Policy", "Cross-Origin-Opener-Policy", "Strict-Transport-Security",
  ]);
  assert.ok(!names({ ...production, development: true }).includes("Strict-Transport-Security"));
});
