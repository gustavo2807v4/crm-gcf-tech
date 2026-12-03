"use server";

import { executar, executarAcao, formParaObjeto } from "@/lib/acoes";
import { atualizarAnotacao, concluirAnotacao, criarAnotacao, excluirAnotacao } from "@/lib/data";
import type { EstadoAcao } from "@/lib/estado-acao";
import { anotacaoSchema, concluirTarefaSchema } from "@/lib/validations";

export async function salvarAnotacao(id: string | null, _estadoAnterior: EstadoAcao, formData: FormData) {
  return executarAcao(
    anotacaoSchema,
    formParaObjeto(formData),
    (dados) => (id ? atualizarAnotacao(id, dados) : criarAnotacao(dados)),
    id ? "Anotação atualizada" : "Anotado ✓",
  );
}

/** Checkbox: lembrete feito / ideia arquivada (ou desfaz). */
export async function concluirAnotacaoAction(id: string, concluida: boolean, tipo: "lembrete" | "ideia") {
  const mensagem =
    tipo === "ideia" ? (concluida ? "Ideia arquivada" : "Ideia reaberta") : concluida ? "Feito ✓" : "Lembrete reaberto";
  // Mesmo formato do "concluir tarefa": { concluida: boolean }.
  return executarAcao(concluirTarefaSchema, { concluida }, (d) => concluirAnotacao(id, d.concluida), mensagem);
}

export async function excluirAnotacaoAction(id: string) {
  return executar(() => excluirAnotacao(id), "Anotação excluída");
}
