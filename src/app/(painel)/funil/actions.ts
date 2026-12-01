"use server";

import type { EtapaFunil } from "@/generated/prisma/enums";
import { executar, executarAcao, formParaObjeto } from "@/lib/acoes";
import {
  atualizarOportunidade,
  criarOportunidade,
  excluirOportunidade,
  moverOportunidade,
} from "@/lib/data";
import type { EstadoAcao } from "@/lib/estado-acao";
import { ROTULO_ETAPA } from "@/lib/rotulos";
import { moverOportunidadeSchema, oportunidadeSchema } from "@/lib/validations";

export async function salvarOportunidade(
  id: string | null,
  _estadoAnterior: EstadoAcao,
  formData: FormData,
) {
  return executarAcao(
    oportunidadeSchema,
    formParaObjeto(formData),
    (dados) => (id ? atualizarOportunidade(id, dados) : criarOportunidade(dados)),
    id ? "Oportunidade atualizada" : "Oportunidade criada",
  );
}

/** Kanban: arrastar o card ou "Mover para". O motivo só vale para Perdido. */
export async function moverOportunidadeAction(id: string, etapa: EtapaFunil, motivoPerda?: string) {
  return executarAcao(
    moverOportunidadeSchema,
    { etapa, motivoPerda },
    (dados) => moverOportunidade(id, dados.etapa, dados.motivoPerda),
    `Movida para ${ROTULO_ETAPA[etapa] ?? "outra etapa"}`,
  );
}

export async function excluirOportunidadeAction(id: string) {
  return executar(() => excluirOportunidade(id), "Oportunidade excluída");
}
