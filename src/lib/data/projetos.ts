import "server-only";
import { db } from "@/lib/db";
import type { StatusProjeto } from "@/generated/prisma/enums";
import { hoje } from "@/lib/datas";
import type { ProjetoInput } from "@/lib/validations";
import { NaoEncontrado } from "./erros";

export type FiltroProjetos = {
  status?: StatusProjeto;
  clienteId?: string;
  /** Procura no título do projeto. */
  busca?: string;
};

const relacoes = {
  cliente: { select: { id: true, nome: true, empresa: true } },
  servico: { select: { id: true, nome: true } },
} as const;

export async function listarProjetos(filtro: FiltroProjetos = {}) {
  const busca = filtro.busca?.trim();
  return db.projeto.findMany({
    where: {
      status: filtro.status,
      clienteId: filtro.clienteId,
      titulo: busca ? { contains: busca } : undefined,
    },
    include: relacoes,
    orderBy: [{ status: "asc" }, { dataEntrega: "asc" }, { criadoEm: "desc" }],
  });
}
export type ProjetoListado = Awaited<ReturnType<typeof listarProjetos>>[number];

export async function buscarProjeto(id: string) {
  const projeto = await db.projeto.findUnique({ where: { id }, include: relacoes });
  if (!projeto) throw new NaoEncontrado("Projeto");
  return projeto;
}

export async function criarProjeto(dados: ProjetoInput) {
  return db.projeto.create({ data: comDataDeEntrega(dados) });
}

export async function atualizarProjeto(id: string, dados: ProjetoInput) {
  await buscarProjeto(id);
  return db.projeto.update({ where: { id }, data: comDataDeEntrega(dados) });
}

/** Usado pelo kanban: só troca a coluna. */
export async function alterarStatusProjeto(id: string, status: StatusProjeto) {
  const projeto = await buscarProjeto(id);
  return db.projeto.update({
    where: { id },
    data: comDataDeEntrega({ status, dataEntrega: projeto.dataEntrega }),
  });
}

export async function excluirProjeto(id: string) {
  await buscarProjeto(id);
  await db.projeto.delete({ where: { id } });
}

/**
 * Projeto marcado como entregue sem data ganha a data de hoje — senão ele
 * nunca entraria no "faturamento do mês".
 */
function comDataDeEntrega<T extends { status: StatusProjeto; dataEntrega: Date | null }>(
  dados: T,
): T {
  if (dados.status === "entregue" && !dados.dataEntrega) {
    return { ...dados, dataEntrega: hoje() };
  }
  return dados;
}
