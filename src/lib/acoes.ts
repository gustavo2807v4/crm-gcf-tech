import "server-only";
import { refresh } from "next/cache";
import { z } from "zod";
import { sessaoValida } from "@/lib/auth/sessao";
import { ErroDeNegocio } from "@/lib/data/erros";
import { errosPorCampo } from "@/lib/validations";
import type { EstadoAcao } from "@/lib/estado-acao";

const SEM_SESSAO: EstadoAcao = { ok: false, mensagem: "Sua sessão expirou. Entre de novo." };

/**
 * Envolve a lógica de uma Server Action: confere a sessão, valida com o
 * schema, chama a camada de dados, atualiza a tela e traduz erros conhecidos.
 */
export async function executarAcao<S extends z.ZodType>(
  schema: S,
  entrada: unknown,
  operacao: (dados: z.infer<S>) => Promise<unknown>,
  mensagemSucesso: string,
): Promise<EstadoAcao> {
  if (!(await sessaoValida())) return { ...SEM_SESSAO, enviadoEm: Date.now() };
  const validacao = schema.safeParse(entrada);
  if (!validacao.success) {
    return {
      ok: false,
      mensagem: "Revise os campos destacados.",
      erros: errosPorCampo(validacao.error),
      enviadoEm: Date.now(),
    };
  }
  return executar(() => operacao(validacao.data), mensagemSucesso);
}

/** Versão sem formulário (excluir, mudar status). */
export async function executar(
  operacao: () => Promise<unknown>,
  mensagemSucesso: string,
): Promise<EstadoAcao> {
  // Server Actions são endpoints públicos: toda chamada precisa provar que está logada.
  if (!(await sessaoValida())) return { ...SEM_SESSAO, enviadoEm: Date.now() };
  try {
    await operacao();
  } catch (erro) {
    if (erro instanceof ErroDeNegocio) {
      return { ok: false, mensagem: erro.message, enviadoEm: Date.now() };
    }
    console.error(erro);
    return { ok: false, mensagem: "Erro inesperado. Veja o terminal.", enviadoEm: Date.now() };
  }
  // Pede ao navegador para buscar de novo os dados da página atual.
  refresh();
  return { ok: true, mensagem: mensagemSucesso, enviadoEm: Date.now() };
}

/** FormData -> objeto simples, para o Zod validar. */
export function formParaObjeto(formData: FormData) {
  return Object.fromEntries(formData.entries());
}
