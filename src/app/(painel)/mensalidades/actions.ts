"use server";

import { StatusMensalidade } from "@/generated/prisma/enums";
import { executar, executarAcao, formParaObjeto } from "@/lib/acoes";
import {
  alterarStatusMensalidade,
  desfazerPagamento,
  alterarValorMensalidade,
  atualizarMensalidade,
  criarMensalidade,
  excluirMensalidade,
  registrarPagamento,
} from "@/lib/data";
import { ErroDeNegocio } from "@/lib/data/erros";
import type { EstadoAcao } from "@/lib/estado-acao";
import { mensalidadeSchema, valorMensalidadeSchema } from "@/lib/validations";

export async function salvarMensalidade(
  id: string | null,
  _estadoAnterior: EstadoAcao,
  formData: FormData,
) {
  return executarAcao(
    mensalidadeSchema,
    formParaObjeto(formData),
    (dados) => (id ? atualizarMensalidade(id, dados) : criarMensalidade(dados)),
    id ? "Mensalidade atualizada" : "Mensalidade criada",
  );
}

export async function mudarStatusMensalidade(id: string, status: StatusMensalidade) {
  return executar(
    async () => {
      if (!Object.values(StatusMensalidade).includes(status)) throw new ErroDeNegocio("Status inválido");
      await alterarStatusMensalidade(id, status);
    },
    status === "ativa" ? "Mensalidade reativada" : "Mensalidade cancelada",
  );
}

export async function excluirMensalidadeAction(id: string) {
  return executar(() => excluirMensalidade(id), "Mensalidade excluída");
}

/** Edição rápida do valor, direto na tabela. `valor` vem como texto ("250,00"). */
export async function alterarValorMensalidadeAction(id: string, valor: string) {
  return executarAcao(
    valorMensalidadeSchema,
    { valorMensal: valor },
    (dados) => alterarValorMensalidade(id, dados.valorMensal),
    "Valor atualizado",
  );
}

/** Marca a cobrança deste mês como paga. */
export async function pagarMensalidadeAction(id: string) {
  return executar(() => registrarPagamento(id), "Pagamento registrado ✓");
}

/** Desfaz o pagamento deste mês (clique errado). */
export async function desfazerPagamentoAction(id: string) {
  return executar(() => desfazerPagamento(id), "Pagamento desfeito");
}
