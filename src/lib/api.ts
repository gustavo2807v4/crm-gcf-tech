import "server-only";
import { timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { ErroDeNegocio } from "@/lib/data/erros";
import { errosPorCampo } from "@/lib/validations";

/**
 * Helpers das rotas /api/*. Todas as rotas seguem o mesmo formato:
 *
 *   sucesso: 200/201 { "dados": ... }
 *   erro:    4xx/5xx { "erro": "mensagem", "campos"?: { campo: "mensagem" } }
 *
 * Autenticação: header `x-api-key` igual à variável API_KEY do .env.
 * Por quê? Estas rotas existem para sistemas externos (o futuro assistente,
 * n8n, Zapier...). Sem chave, qualquer um na rede leria seus dados.
 */

function chaveValida(recebida: string | null) {
  const esperada = process.env.API_KEY;
  if (!esperada || !recebida) return false;
  const a = Buffer.from(recebida);
  const b = Buffer.from(esperada);
  // timingSafeEqual compara em tempo constante (evita ataque de tempo).
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Envolve um handler: confere a chave, executa e converte erros em respostas.
 */
export function rota<C>(handler: (request: Request, contexto: C) => Promise<Response>) {
  return async (request: Request, contexto: C): Promise<Response> => {
    if (!chaveValida(request.headers.get("x-api-key"))) {
      return Response.json({ erro: "Não autorizado: envie o header x-api-key" }, { status: 401 });
    }
    try {
      return await handler(request, contexto);
    } catch (erro) {
      if (erro instanceof z.ZodError) {
        return Response.json(
          { erro: "Dados inválidos", campos: errosPorCampo(erro) },
          { status: 400 },
        );
      }
      if (erro instanceof ErroDeNegocio) {
        return Response.json({ erro: erro.message }, { status: erro.status });
      }
      console.error(erro);
      return Response.json({ erro: "Erro interno" }, { status: 500 });
    }
  };
}

export function ok(dados: unknown, status = 200) {
  return Response.json({ dados }, { status });
}

/** Lê o corpo JSON; corpo inválido vira 400 em vez de 500. */
export async function lerJSON(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new ErroDeNegocio("Corpo da requisição não é um JSON válido");
  }
}

/** Query string (?status=ativo) -> objeto simples para validar com Zod. */
export function query(request: Request) {
  return Object.fromEntries(new URL(request.url).searchParams);
}
