"use server";

import { executar, executarAcao, formParaObjeto } from "@/lib/acoes";
import { atualizarTarefa, concluirTarefa, criarTarefa, excluirTarefa } from "@/lib/data";
import type { EstadoAcao } from "@/lib/estado-acao";
import { concluirTarefaSchema, tarefaSchema } from "@/lib/validations";

export async function salvarTarefa(id: string | null, _estadoAnterior: EstadoAcao, formData: FormData) {
  return executarAcao(
    tarefaSchema,
    formParaObjeto(formData),
    (dados) => (id ? atualizarTarefa(id, dados) : criarTarefa(dados)),
    id ? "Tarefa atualizada" : "Tarefa criada",
  );
}

/** Checkbox da lista: marca ou desmarca. */
export async function concluirTarefaAction(id: string, concluida: boolean) {
  return executarAcao(
    concluirTarefaSchema,
    { concluida },
    (dados) => concluirTarefa(id, dados.concluida),
    concluida ? "Tarefa concluída ✓" : "Tarefa reaberta",
  );
}

export async function excluirTarefaAction(id: string) {
  return executar(() => excluirTarefa(id), "Tarefa excluída");
}
