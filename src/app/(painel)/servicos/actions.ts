"use server";

import { executar, executarAcao, formParaObjeto } from "@/lib/acoes";
import { alterarPrecoServico, atualizarServico, criarServico, excluirServico } from "@/lib/data";
import type { EstadoAcao } from "@/lib/estado-acao";
import { precoServicoSchema, servicoSchema } from "@/lib/validations";

export async function salvarServico(
  id: string | null,
  _estadoAnterior: EstadoAcao,
  formData: FormData,
) {
  return executarAcao(
    servicoSchema,
    formParaObjeto(formData),
    (dados) => (id ? atualizarServico(id, dados) : criarServico(dados)),
    id ? "Serviço atualizado" : "Serviço cadastrado",
  );
}

export async function excluirServicoAction(id: string) {
  return executar(() => excluirServico(id), "Serviço excluído");
}

/** Edição rápida do preço, direto na tabela. `valor` vem como texto ("1.500,00"). */
export async function alterarPrecoServicoAction(id: string, valor: string) {
  return executarAcao(
    precoServicoSchema,
    { precoPadrao: valor },
    (dados) => alterarPrecoServico(id, dados.precoPadrao),
    "Preço atualizado",
  );
}
