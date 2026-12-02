/**
 * Cópia de segurança do banco SQLite. Usado pelo `npm run backup` e pelo seed
 * (que faz um backup antes de apagar tudo).
 *
 * Por que não só copiar o arquivo? Com o painel aberto, o SQLite pode estar no
 * meio de uma escrita; a API de backup do better-sqlite3 tira uma "foto"
 * consistente mesmo com o servidor rodando.
 */
import "dotenv/config";
import Database from "better-sqlite3";
import { mkdirSync, readdirSync, rmSync } from "node:fs";
import path from "node:path";
import { clienteTurso } from "./turso";

/** Quantos backups manter; os mais antigos são apagados. */
const MANTER = 30;

export async function fazerBackup(motivo = "manual") {
  const origem = caminhoDoBanco();
  // BACKUP_DIR permite apontar para uma pasta do Google Drive/OneDrive, por exemplo.
  const pasta = path.resolve(process.env.BACKUP_DIR || "backups");
  mkdirSync(pasta, { recursive: true });

  const destino = path.join(pasta, `gcf-${carimbo()}-${motivo}.db`);
  const banco = new Database(origem, { readonly: true, fileMustExist: true });
  try {
    await banco.backup(destino);
  } finally {
    banco.close();
  }

  apagarAntigos(pasta);
  return destino;
}

/**
 * Backup do banco online (Turso): baixa tudo para um arquivo SQLite comum,
 * que abre igual aos outros backups (e pode virar o prisma/dev.db se precisar).
 */
export async function fazerBackupDoTurso(motivo = "manual") {
  const pasta = path.resolve(process.env.BACKUP_DIR || "backups");
  mkdirSync(pasta, { recursive: true });
  const destino = path.join(pasta, `gcf-${carimbo()}-${motivo}-online.db`);

  const turso = clienteTurso();
  const copia = new Database(destino);
  try {
    const esquema = await turso.execute(
      "select type, name, sql from sqlite_master where sql is not null and name not like 'sqlite_%' order by type = 'table' desc",
    );
    const tabelas = esquema.rows.filter((l) => l.type === "table").map((l) => String(l.name));
    const dados = new Map<string, Record<string, unknown>[]>();
    for (const t of tabelas) {
      const r = await turso.execute(`select * from "${t}"`);
      dados.set(t, r.rows.map((l) => Object.fromEntries(r.columns.map((c) => [c, l[c]]))));
    }

    copia.transaction(() => {
      for (const l of esquema.rows) copia.exec(String(l.sql));
      for (const [t, linhas] of dados) {
        for (const linha of linhas) {
          const cols = Object.keys(linha);
          copia
            .prepare(`insert into "${t}" (${cols.map((c) => `"${c}"`).join(", ")}) values (${cols.map(() => "?").join(", ")})`)
            .run(...cols.map((c) => (typeof linha[c] === "bigint" ? Number(linha[c]) : linha[c])));
        }
      }
    })();
  } catch (erro) {
    copia.close();
    rmSync(destino, { force: true }); // não deixa backup pela metade
    throw erro;
  } finally {
    turso.close();
  }
  copia.close();

  apagarAntigos(pasta);
  return destino;
}

function caminhoDoBanco() {
  const url = process.env.DATABASE_URL;
  if (!url?.startsWith("file:")) {
    throw new Error("DATABASE_URL precisa ser um arquivo SQLite (file:...). Veja o .env");
  }
  return path.resolve(url.slice("file:".length));
}

/** 2026-10-29_20-15-03 — ordena certo por nome, sem caracteres proibidos no Windows. */
function carimbo() {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return (
    `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}` +
    `_${p(d.getHours())}-${p(d.getMinutes())}-${p(d.getSeconds())}`
  );
}

function apagarAntigos(pasta: string) {
  const backups = readdirSync(pasta)
    .filter((nome) => nome.startsWith("gcf-") && nome.endsWith(".db"))
    .sort()
    .reverse(); // mais novos primeiro
  for (const nome of backups.slice(MANTER)) rmSync(path.join(pasta, nome));
}
