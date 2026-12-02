/**
 * Banco online (Turso). Lê TURSO_DATABASE_URL e TURSO_AUTH_TOKEN do .env.
 *
 *   npm run turso -- migrar   aplica no Turso as migrações de prisma/migrations
 *                             que ainda faltam (rode depois de toda migração nova)
 *   npm run turso -- copiar   copia os dados do banco do PC (DATABASE_URL=file:...)
 *                             para o Turso. Só roda com o Turso vazio.
 *   npm run turso -- status   mostra quantos registros há em cada tabela
 *
 * Por que um script nosso? O `prisma migrate deploy` só fala com arquivo SQLite;
 * aqui aplicamos o mesmo migration.sql e anotamos na mesma tabela que o Prisma usa.
 */
import "dotenv/config";
import { createClient, type Client } from "@libsql/client";
import Database from "better-sqlite3";
import { createHash, randomUUID } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

export function clienteTurso(): Client {
  const url = process.env.TURSO_DATABASE_URL;
  const authToken = process.env.TURSO_AUTH_TOKEN;
  if (!url || !authToken) {
    throw new Error("Faltam TURSO_DATABASE_URL e TURSO_AUTH_TOKEN no .env");
  }
  return createClient({ url, authToken });
}

/** Tabelas do app (sem as internas do SQLite e do Prisma). */
export async function tabelasDoApp(turso: Client) {
  const r = await turso.execute(
    "select name from sqlite_master where type='table' and name not like 'sqlite_%' and name not like '\\_%' escape '\\'",
  );
  return r.rows.map((l) => String(l.name));
}

async function migrar(turso: Client) {
  await turso.execute(`CREATE TABLE IF NOT EXISTS "_prisma_migrations" (
    "id" TEXT PRIMARY KEY NOT NULL, "checksum" TEXT NOT NULL, "finished_at" DATETIME,
    "migration_name" TEXT NOT NULL, "logs" TEXT, "rolled_back_at" DATETIME,
    "started_at" DATETIME NOT NULL DEFAULT current_timestamp, "applied_steps_count" INTEGER UNSIGNED NOT NULL DEFAULT 0)`);
  const feitas = new Set(
    (await turso.execute(`select migration_name from _prisma_migrations where finished_at is not null`)).rows.map(
      (l) => String(l.migration_name),
    ),
  );

  const pasta = path.resolve("prisma/migrations");
  const pendentes = readdirSync(pasta, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !feitas.has(d.name))
    .map((d) => d.name)
    .sort();
  if (pendentes.length === 0) return console.log("✔ Turso já está com todas as migrações.");

  for (const nome of pendentes) {
    const sql = readFileSync(path.join(pasta, nome, "migration.sql"), "utf8");
    // executeMultiple roda o arquivo inteiro; se uma linha falhar, para ali.
    await turso.executeMultiple(sql);
    await turso.execute({
      sql: `insert into _prisma_migrations (id, checksum, finished_at, migration_name, applied_steps_count)
            values (?, ?, current_timestamp, ?, 1)`,
      args: [randomUUID(), createHash("sha256").update(sql).digest("hex"), nome],
    });
    console.log(`✔ Migração aplicada: ${nome}`);
  }
}

/** Ordem de cópia: uma tabela só depois das tabelas que ela referencia. */
function ordemPorDependencia(local: Database.Database, tabelas: string[]) {
  const deps = new Map(
    tabelas.map((t) => [
      t,
      (local.prepare(`pragma foreign_key_list("${t}")`).all() as { table: string }[])
        .map((f) => f.table)
        .filter((x) => x !== t),
    ]),
  );
  const ordem: string[] = [];
  const visitar = (t: string) => {
    if (ordem.includes(t)) return;
    for (const d of deps.get(t) ?? []) visitar(d);
    ordem.push(t);
  };
  tabelas.forEach(visitar);
  return ordem;
}

async function copiar(turso: Client) {
  const url = process.env.DATABASE_URL ?? "";
  if (!url.startsWith("file:")) throw new Error("DATABASE_URL do .env precisa apontar para o banco do PC (file:...)");
  const local = new Database(path.resolve(url.slice(5)), { readonly: true, fileMustExist: true });

  const tabelas = await tabelasDoApp(turso);
  for (const t of tabelas) {
    const n = Number((await turso.execute(`select count(*) n from "${t}"`)).rows[0].n);
    if (n > 0) throw new Error(`O Turso já tem dados (tabela ${t}). Nada foi copiado.`);
  }

  const passos = [];
  for (const t of ordemPorDependencia(local, tabelas)) {
    const linhas = local.prepare(`select * from "${t}"`).all() as Record<string, unknown>[];
    for (const linha of linhas) {
      const colunas = Object.keys(linha);
      passos.push({
        sql: `insert into "${t}" (${colunas.map((c) => `"${c}"`).join(", ")}) values (${colunas.map(() => "?").join(", ")})`,
        args: colunas.map((c) => linha[c] as never),
      });
    }
    console.log(`  ${t.padEnd(20)} ${linhas.length}`);
  }
  // Tudo numa transação: ou copia tudo, ou nada.
  await turso.batch(passos, "write");
  local.close();
  console.log(`✔ ${passos.length} registros copiados para o Turso.`);
}

async function status(turso: Client) {
  for (const t of await tabelasDoApp(turso)) {
    const n = (await turso.execute(`select count(*) n from "${t}"`)).rows[0].n;
    console.log(`  ${t.padEnd(20)} ${n}`);
  }
}

async function main() {
  const comando = process.argv[2];
  const turso = clienteTurso();
  try {
    if (comando === "migrar") await migrar(turso);
    else if (comando === "copiar") await copiar(turso);
    else if (comando === "status") await status(turso);
    else console.log("Use: npm run turso -- migrar | copiar | status");
  } finally {
    turso.close();
  }
}

// Só roda quando chamado direto (o backup importa as funções acima).
if (process.argv[1]?.replace(/\\/g, "/").endsWith("scripts/turso.ts")) {
  main().catch((e) => {
    console.error("✖", e instanceof Error ? e.message : e);
    process.exit(1);
  });
}
