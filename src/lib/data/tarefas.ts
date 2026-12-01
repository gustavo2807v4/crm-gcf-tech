import "server-only";
import { db } from "@/lib/db";
import { diferencaEmDias, somarDias } from "@/lib/datas";
import type { TarefaInput } from "@/lib/validations";
import { NaoEncontrado } from "./erros";
import { hojeDaRequisicao } from "./relogio";

/** Concluídas continuam visíveis por este tempo (dá para desfazer um clique errado). */
const DIAS_CONCLUIDAS_VISIVEIS = 7;

export type FiltroTarefas = {
  clienteId?: string;
  /** pendentes (padrão), concluidas ou todas. */
  situacao?: "pendentes" | "concluidas" | "todas";
};

const relacoes = { cliente: { select: { id: true, nome: true, empresa: true } } } as const;

export async function listarTarefas(filtro: FiltroTarefas = {}) {
  const referencia = await hojeDaRequisicao();
  const situacao = filtro.situacao ?? "pendentes";

  const tarefas = await db.tarefa.findMany({
    where: {
      clienteId: filtro.clienteId,
      ...(situacao === "pendentes" && { concluida: false }),
      ...(situacao === "concluidas" && {
        concluida: true,
        concluidaEm: { gte: somarDias(referencia, -DIAS_CONCLUIDAS_VISIVEIS) },
      }),
    },
    include: relacoes,
    orderBy: [{ concluida: "asc" }, { vencimento: "asc" }, { criadoEm: "asc" }],
  });

  return tarefas.map((t) => ({
    ...t,
    /** Negativo = atrasada há N dias; 0 = hoje; positivo = daqui a N dias. */
    diasParaVencer: diferencaEmDias(referencia, t.vencimento),
  }));
}
export type TarefaListada = Awaited<ReturnType<typeof listarTarefas>>[number];

/** Atrasadas + de hoje: o "o que eu preciso fazer agora". */
export async function tarefasDeHoje(clienteId?: string) {
  const pendentes = await listarTarefas({ clienteId });
  return pendentes.filter((t) => t.diasParaVencer <= 0);
}

export async function criarTarefa(dados: TarefaInput) {
  return db.tarefa.create({ data: dados });
}

export async function atualizarTarefa(id: string, dados: TarefaInput) {
  await garantirQueExiste(id);
  return db.tarefa.update({ where: { id }, data: dados });
}

/** Marca ou desmarca. Guarda quando foi concluída. */
export async function concluirTarefa(id: string, concluida: boolean) {
  await garantirQueExiste(id);
  return db.tarefa.update({
    where: { id },
    data: { concluida, concluidaEm: concluida ? new Date() : null },
  });
}

export async function excluirTarefa(id: string) {
  await garantirQueExiste(id);
  await db.tarefa.delete({ where: { id } });
}

async function garantirQueExiste(id: string) {
  const existe = await db.tarefa.count({ where: { id } });
  if (!existe) throw new NaoEncontrado("Tarefa");
}
