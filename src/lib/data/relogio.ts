import "server-only";
import { io } from "next/cache";
import { hoje } from "@/lib/datas";

/**
 * "Hoje" para usar nas consultas. Ler o relógio (`new Date()`) durante o
 * prerender congelaria a data no build; `io()` faz o Next esperar a
 * requisição de verdade antes de ler. Em requisições normais é instantâneo.
 */
export async function hojeDaRequisicao() {
  await io();
  return hoje();
}

/** "Agora" (data e hora), lido só na hora da requisição, pelo mesmo motivo. */
export async function agoraDaRequisicao() {
  await io();
  return new Date();
}
