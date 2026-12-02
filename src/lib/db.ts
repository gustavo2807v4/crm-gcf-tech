import "server-only";
import { io } from "next/cache";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaLibSql } from "@prisma/adapter-libsql";
import { PrismaClient } from "@/generated/prisma/client";

/**
 * Online (Vercel) o banco é o Turso: um SQLite na nuvem, endereço libsql://...
 * No PC continua o arquivo prisma/dev.db (file:...). O schema é o mesmo nos dois.
 */
function criarAdapter() {
  const url = process.env.DATABASE_URL ?? "file:./prisma/dev.db";
  if (url.startsWith("libsql://") || url.startsWith("https://")) {
    return new PrismaLibSql({ url, authToken: process.env.TURSO_AUTH_TOKEN });
  }
  return new PrismaBetterSqlite3({ url });
}

/**
 * Instância única do Prisma.
 *
 * Em dev o Next recarrega os módulos a cada alteração; sem guardar a instância
 * em `globalThis`, cada reload abriria uma nova conexão com o banco.
 */
function criarCliente() {
  return new PrismaClient({ adapter: criarAdapter() }).$extends({
    query: {
      // O driver do SQLite local é síncrono. Com Cache Components ligado, o Next
      // poderia executar a consulta durante o build e "congelar" o resultado
      // na página. `io()` avisa: "isto é I/O, rode no momento da requisição".
      // Fora do prerender ele resolve na hora, então não custa nada.
      async $allOperations({ args, query }) {
        await io();
        return query(args);
      },
    },
  });
}

type ClienteDb = ReturnType<typeof criarCliente>;

const globalParaPrisma = globalThis as unknown as { prisma?: ClienteDb };

export const db = globalParaPrisma.prisma ?? criarCliente();

if (process.env.NODE_ENV !== "production") globalParaPrisma.prisma = db;
