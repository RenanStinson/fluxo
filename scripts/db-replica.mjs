// Réplica local do banco do Fluxo (PGlite em memória) para verificar o esquema sem tocar na produção.
//
//   node scripts/db-replica.mjs test           Aplica as migrações e roda os testes SQL de supabase/tests.
//   node scripts/db-replica.mjs run -- <cmd>   Aplica as migrações, serve a réplica em 127.0.0.1 e roda <cmd>
//                                              com DATABASE_URL e DIRECT_URL apontando para ela.
//   --empty                                    Só o ambiente do Supabase, sem migrações (para testar o deploy).
//
// A réplica começa por prisma/replica/supabase.sql, que reproduz o mínimo do Supabase usado pelas migrações.
import { spawn } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";

const root = join(import.meta.dirname, "..");
const [mode, ...rest] = process.argv.slice(2);
const empty = rest.includes("--empty");
const separator = rest.indexOf("--");
const command = separator === -1 ? [] : rest.slice(separator + 1);

function sqlFiles(directory, pick) {
  return readdirSync(join(root, directory), { withFileTypes: true }).map(pick).filter(Boolean).sort()
    .map((file) => ({ name: file, sql: readFileSync(join(root, directory, file), "utf8") }));
}

async function replica() {
  const db = await PGlite.create();
  await db.exec(readFileSync(join(root, "prisma/replica/supabase.sql"), "utf8"));
  if (!empty) {
    const migrations = sqlFiles("prisma/migrations", (item) => item.isDirectory() && `${item.name}/migration.sql`);
    for (const { name, sql } of migrations) {
      try {
        await db.exec(sql);
      } catch (error) {
        throw new Error(`A migração ${name} falhou na réplica: ${error.message}`);
      }
    }
    console.log(`Réplica pronta com ${migrations.length} migrações.`);
  }
  return db;
}

async function runTests() {
  const db = await replica();
  const tests = sqlFiles("supabase/tests", (item) => item.isFile() && item.name.endsWith(".sql") && item.name);
  let failed = 0;
  for (const { name, sql } of tests) {
    try {
      await db.exec(sql);
      console.log(`ok ${name}`);
    } catch (error) {
      failed += 1;
      console.log(`FALHOU ${name}: ${error.message}`);
    } finally {
      await db.exec("rollback").catch(() => {});
    }
  }
  await db.close();
  console.log(`${tests.length - failed} de ${tests.length} testes SQL passaram.`);
  return failed === 0 ? 0 : 1;
}

async function runCommand() {
  if (command.length === 0) throw new Error("Informe o comando depois de --.");
  const db = await replica();
  const port = 54329;
  const server = new PGLiteSocketServer({ db, host: "127.0.0.1", port, maxConnections: 8 });
  await server.start();
  const url = `postgresql://postgres:postgres@127.0.0.1:${port}/postgres?sslmode=disable`;
  const code = await new Promise((resolve) => {
    const child = spawn(command.join(" "), {
      shell: true,
      stdio: "inherit",
      env: { ...process.env, DATABASE_URL: url, DIRECT_URL: url },
    });
    child.on("exit", (status) => resolve(status ?? 1));
  });
  await server.stop();
  await db.close();
  return code;
}

try {
  if (mode === "test") process.exitCode = await runTests();
  else if (mode === "run") process.exitCode = await runCommand();
  else throw new Error("Use: node scripts/db-replica.mjs test | run [--empty] -- <comando>");
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
