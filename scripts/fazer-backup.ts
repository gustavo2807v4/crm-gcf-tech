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
