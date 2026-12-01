"use server";

import { StatusProjeto } from "@/generated/prisma/enums";
import { executar, executarAcao, formParaObjeto } from "@/lib/acoes";
import { alterarStatusProjeto, atualizarProjeto, criarProjeto, excluirProjeto } from "@/lib/data";
import { ErroDeNegocio } from "@/lib/data/erros";
import type { EstadoAcao } from "@/lib/estado-acao";
import { ROTULO_STATUS_PROJETO } from "@/lib/rotulos";
import { projetoSchema } from "@/lib/validations";

export async function salvarProjeto(
  id: string | null,
  _estadoAnterior: EstadoAcao,
  formData: FormData,
) {
  return executarAcao(
    projetoSchema,
    formParaObjeto(formData),
    (dados) => (id ? atualizarProjeto(id, dados) : criarProjeto(dados)),
    id ? "Projeto atualizado" : "Projeto criado",
  );
}

/** Chamado pelo kanban ao arrastar um card de coluna. */
export async function moverProjeto(id: string, status: StatusProjeto) {
  return executar(async () => {
    // Server Actions são endpoints públicos: nunca confie no que chega.
    if (!Object.values(StatusProjeto).includes(status)) throw new ErroDeNegocio("Status inválido");
    await alterarStatusProjeto(id, status);
  }, `Movido para "${ROTULO_STATUS_PROJETO[status]}"`);
}

export async function excluirProjetoAction(id: string) {
  return executar(() => excluirProjeto(id), "Projeto excluído");
}
