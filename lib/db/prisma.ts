import "server-only";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "@/generated/prisma/client";

import { readDatabaseUrl } from "./connection-string";

const globalForPrisma = globalThis as typeof globalThis & {
  prisma?: PrismaClient;
};

let prisma = globalForPrisma.prisma;

export function getPrisma() {
  if (!prisma) {
    const connectionString = readDatabaseUrl(
      "DATABASE_URL",
      process.env.DATABASE_URL,
    );
    prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

    if (process.env.NODE_ENV !== "production") {
      globalForPrisma.prisma = prisma;
    }
  }

  return prisma;
}
