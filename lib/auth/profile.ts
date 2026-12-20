import type { User } from "@supabase/supabase-js";

function displayText(value: unknown) {
  return typeof value === "string" ? value.trim() || undefined : undefined;
}

function googleProfilePhoto(value: unknown) {
  if (typeof value !== "string") return;
  const url = URL.parse(value);
  if (url?.protocol === "https:" && /^lh[3-6]\.googleusercontent\.com$/.test(url.hostname)
    && !url.port && !url.username && !url.password) return url.href;
}

export function readAccountProfile(user: User) {
  const googleIdentity = user.identities?.find((identity) => identity.provider === "google");
  const providers = new Set([
    ...(user.identities?.map(({ provider }) => provider) ?? []),
    ...(user.app_metadata.providers ?? []),
    user.app_metadata.provider,
  ]);
  const metadata = [googleIdentity?.identity_data, user.user_metadata];
  const name = metadata.flatMap((source) => [displayText(source?.full_name), displayText(source?.name)]).find(Boolean);
  const photo = providers.has("google")
    ? metadata.flatMap((source) => [googleProfilePhoto(source?.avatar_url), googleProfilePhoto(source?.picture)]).find(Boolean)
    : undefined;
  const email = displayText(user.email);
  const initials = name?.split(/\s+/).slice(0, 2).map((word) => Array.from(word)[0]).join("").toLocaleUpperCase("pt-BR");
  const methods = [providers.has("google") && "Google", providers.has("email") && "E-mail"].filter(Boolean).join(", ");

  return { name, photo, email, initials, methods, emailVerified: Boolean(email && user.email_confirmed_at) };
}
