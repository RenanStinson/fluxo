import { z } from "zod";

const postgresUrl = z.url({
  protocol: /^postgres(?:ql)?$/,
  hostname: /.+/,
});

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
