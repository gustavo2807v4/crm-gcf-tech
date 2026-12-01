"use server";

import { conversar, historicoSchema, type RespostaDoAssistente } from "@/lib/assistant/agente";
import { sessaoValida } from "@/lib/auth/sessao";
import { ErroDeNegocio } from "@/lib/data/erros";

export type ResultadoPergunta = { ok: true; resposta: RespostaDoAssistente } | { ok: false; erro: string };

/** A tela de chat manda a conversa inteira; o assistente responde a última pergunta. */
export async function perguntarAction(historico: unknown): Promise<ResultadoPergunta> {
  if (!(await sessaoValida())) return { ok: false, erro: "Sua sessão expirou. Entre de novo." };

  const validacao = historicoSchema.safeParse(historico);
  if (!validacao.success) return { ok: false, erro: validacao.error.issues[0]?.message ?? "Pergunta inválida" };

  try {
    return { ok: true, resposta: await conversar(validacao.data) };
  } catch (erro) {
    if (erro instanceof ErroDeNegocio) return { ok: false, erro: erro.message };
    console.error(erro);
    return { ok: false, erro: "Erro inesperado no assistente. Veja o terminal." };
  }
}
