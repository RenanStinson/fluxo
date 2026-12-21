import { z } from "zod";

const postgresUrl = z.url({
  protocol: /^postgres(?:ql)?$/,
  hostname: /.+/,
});

/** Esquema próprio do histórico do Prisma Migrate, fora do `public` exposto pela API do Supabase. */
export const migrationHistorySchema = "prisma_migrations";

export function readDatabaseUrl(
  variable: "DATABASE_URL" | "DIRECT_URL",
  value: string | undefined,
) {
  const result = postgresUrl.safeParse(value?.trim());

  if (!result.success) {
    throw new Error(`Configure ${variable} com uma URL PostgreSQL válida.`);
  }

  return result.data;
}

/**
 * URL usada pelo Prisma Migrate: o parâmetro `schema` só define onde fica a tabela `_prisma_migrations`;
 * os modelos declaram os próprios esquemas (`auth` e `public`).
 */
export function migrationUrl(value: string) {
  const url = new URL(readDatabaseUrl("DIRECT_URL", value));
  url.searchParams.set("schema", migrationHistorySchema);
  return url.toString();
}
