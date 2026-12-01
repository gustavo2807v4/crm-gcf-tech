"use server";

/**
 * Server Actions: funções que rodam no servidor, chamadas direto do
 * formulário. São finas de propósito — validam e repassam para lib/data.
 */
import { executar, executarAcao, formParaObjeto } from "@/lib/acoes";
import {
  atualizarCliente,
  criarCliente,
  excluirAtividade,
  excluirCliente,
  registrarAtividade,
  registrarVenda,
} from "@/lib/data";
import type { EstadoAcao } from "@/lib/estado-acao";
import { atividadeSchema, clienteSchema, vendaSchema } from "@/lib/validations";

export async function salvarCliente(
  id: string | null,
  _estadoAnterior: EstadoAcao,
  formData: FormData,
) {
  return executarAcao(
    clienteSchema,
    formParaObjeto(formData),
    (dados) => (id ? atualizarCliente(id, dados) : criarCliente(dados)),
    id ? "Cliente atualizado" : "Cliente cadastrado",
  );
}

export async function excluirClienteAction(id: string) {
  return executar(() => excluirCliente(id), "Cliente excluído");
}

/** Vários serviços de uma vez: pontuais viram projetos, mensais viram mensalidades. */
export async function registrarVendaAction(_estadoAnterior: EstadoAcao, formData: FormData) {
  return executarAcao(
    vendaSchema,
    formParaObjeto(formData),
    registrarVenda,
    "Venda registrada: projetos e mensalidades criados",
  );
}

/** Linha do tempo: registra um contato (e, se pedido, agenda o próximo passo). */
export async function registrarAtividadeAction(_estadoAnterior: EstadoAcao, formData: FormData) {
  return executarAcao(
    atividadeSchema,
    formParaObjeto(formData),
    registrarAtividade,
    formData.get("proximoPasso") ? "Registrado e próximo passo agendado" : "Registrado na linha do tempo",
  );
}

export async function excluirAtividadeAction(id: string) {
  return executar(() => excluirAtividade(id), "Registro excluído");
}
