import { loadEnvConfig } from "@next/env";
import { defineConfig } from "prisma/config";

import { readDatabaseUrl } from "./lib/db/connection-string";

loadEnvConfig(process.cwd(), process.env.NODE_ENV !== "production");

const directUrl = process.env.DIRECT_URL?.trim();

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: {
    url: directUrl ? readDatabaseUrl("DIRECT_URL", directUrl) : undefined,
  },
});
