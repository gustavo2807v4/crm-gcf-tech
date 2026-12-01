import "server-only";
import { io } from "next/cache";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "@/generated/prisma/client";

/**
 * Instância única do Prisma.
 *
 * Em dev o Next recarrega os módulos a cada alteração; sem guardar a instância
 * em `globalThis`, cada reload abriria uma nova conexão com o banco.
 */
function criarCliente() {
  const adapter = new PrismaBetterSqlite3({
    url: process.env.DATABASE_URL ?? "file:./prisma/dev.db",
  });

  return new PrismaClient({ adapter }).$extends({
    query: {
      // O driver do SQLite é síncrono. Com Cache Components ligado, o Next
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
