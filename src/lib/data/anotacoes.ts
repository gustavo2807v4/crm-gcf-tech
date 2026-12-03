import "server-only";
import { db } from "@/lib/db";
import type { AnotacaoInput } from "@/lib/validations";
import { NaoEncontrado } from "./erros";
import { agoraDaRequisicao } from "./relogio";

/** Feitas/arquivadas continuam visíveis por este tempo (dá para desfazer). */
const DIAS_CONCLUIDAS_VISIVEIS = 30;

export type FiltroAnotacoes = {
  tipo?: "lembrete" | "ideia";
  projetoId?: string;
  /** pendentes (padrão), concluidas (últimos 30 dias) ou todas. */
  situacao?: "pendentes" | "concluidas" | "todas";
  /** Procura no texto. */
  busca?: string;
};

const relacoes = {
  projeto: { select: { id: true, titulo: true, cliente: { select: { nome: true, empresa: true } } } },
} as const;

export async function listarAnotacoes(filtro: FiltroAnotacoes = {}) {
  const situacao = filtro.situacao ?? "pendentes";
  const busca = filtro.busca?.trim();
  const agora = await agoraDaRequisicao();
  return db.anotacao.findMany({
    where: {
      tipo: filtro.tipo,
      projetoId: filtro.projetoId,
      texto: busca ? { contains: busca } : undefined,
      ...(situacao === "pendentes" && { concluida: false }),
      ...(situacao === "concluidas" && {
        concluida: true,
        concluidaEm: { gte: new Date(agora.getTime() - DIAS_CONCLUIDAS_VISIVEIS * 86_400_000) },
      }),
    },
    include: relacoes,
    // Pendentes: as mais novas no topo. Concluídas: as concluídas por último no topo.
    orderBy: situacao === "concluidas" ? { concluidaEm: "desc" } : { criadoEm: "desc" },
  });
}
export type AnotacaoListada = Awaited<ReturnType<typeof listarAnotacoes>>[number];

/** Projetos para o campo "Projeto" (em andamento primeiro). */
export async function listarOpcoesDeProjetos() {
  const projetos = await db.projeto.findMany({
    select: { id: true, titulo: true, status: true, cliente: { select: { nome: true, empresa: true } } },
    orderBy: [{ status: "asc" }, { titulo: "asc" }],
  });
  return projetos.map((p) => ({ id: p.id, titulo: p.titulo, cliente: p.cliente.empresa ?? p.cliente.nome }));
}

export async function criarAnotacao(dados: AnotacaoInput) {
  return db.anotacao.create({ data: dados });
}

export async function atualizarAnotacao(id: string, dados: AnotacaoInput) {
  await garantirQueExiste(id);
  return db.anotacao.update({ where: { id }, data: dados });
}

/** Lembrete: feito/refazer. Ideia: arquivar/reabrir. */
export async function concluirAnotacao(id: string, concluida: boolean) {
  await garantirQueExiste(id);
  return db.anotacao.update({
    where: { id },
    data: { concluida, concluidaEm: concluida ? new Date() : null },
  });
}

export async function excluirAnotacao(id: string) {
  await garantirQueExiste(id);
  await db.anotacao.delete({ where: { id } });
}

async function garantirQueExiste(id: string) {
  const existe = await db.anotacao.count({ where: { id } });
  if (!existe) throw new NaoEncontrado("Anotação");
}
