import { loadEnvConfig } from "@next/env";
import { defineConfig } from "prisma/config";

import { migrationUrl } from "./lib/db/connection-string";

loadEnvConfig(process.cwd(), process.env.NODE_ENV !== "production");

// Migrações usam a conexão de sessão (DIRECT_URL); o pooler de transação não atende o motor de esquema.
const directUrl = process.env.DIRECT_URL?.trim();

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: {
    url: directUrl ? migrationUrl(directUrl) : undefined,
  },
});
