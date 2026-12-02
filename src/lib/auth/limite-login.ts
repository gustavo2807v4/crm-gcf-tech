import "server-only";
import { headers } from "next/headers";
import { db } from "@/lib/db";

/**
 * Limite de tentativas de login. Com o painel na internet, qualquer um pode
 * tentar adivinhar a senha; isto deixa a tentativa inviável.
 *
 * Fica no banco (e não na memória) porque na Vercel cada acesso pode cair num
 * servidor diferente: um contador em memória zeraria o tempo todo.
 */
const JANELA_MS = 15 * 60 * 1000;
/** Erros seguidos do mesmo IP antes de bloquear por 15 minutos. */
const MAX_POR_IP = 5;
/** Erros de todo mundo somados: segura ataques vindos de muitos IPs. */
const MAX_GERAL = 30;

async function ipDaRequisicao() {
  const h = await headers();
  // A Vercel preenche estes cabeçalhos com o IP real de quem acessou.
  return h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "desconhecido";
}

/** Minutos que faltam para liberar, ou 0 se pode tentar. */
export async function minutosBloqueado() {
  const chave = await ipDaRequisicao();
  const desde = new Date(Date.now() - JANELA_MS);
  const [doIp, geral] = await Promise.all([
    db.tentativaLogin.findMany({
      where: { chave, criadaEm: { gte: desde } },
      orderBy: { criadaEm: "asc" },
      select: { criadaEm: true },
    }),
    db.tentativaLogin.count({ where: { criadaEm: { gte: desde } } }),
  ]);

  const bloqueioIp = doIp.length >= MAX_POR_IP ? doIp[doIp.length - MAX_POR_IP].criadaEm : null;
  if (!bloqueioIp && geral < MAX_GERAL) return 0;
  const inicio = bloqueioIp ?? desde;
  return Math.max(1, Math.ceil((inicio.getTime() + JANELA_MS - Date.now()) / 60000));
}

export async function registrarFalha() {
  await db.tentativaLogin.create({ data: { chave: await ipDaRequisicao() } });
}

/** Login certo: zera os erros deste IP e limpa registros vencidos. */
export async function limparFalhas() {
  const chave = await ipDaRequisicao();
  await db.tentativaLogin.deleteMany({
    where: { OR: [{ chave }, { criadaEm: { lt: new Date(Date.now() - JANELA_MS) } }] },
  });
}
