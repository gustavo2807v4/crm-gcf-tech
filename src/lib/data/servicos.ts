import "server-only";
import { db } from "@/lib/db";
import type { TipoServico } from "@/generated/prisma/enums";
import type { ServicoInput } from "@/lib/validations";
import { ErroDeNegocio, NaoEncontrado } from "./erros";

/** Catálogo de serviços, com quantos projetos/contratos usam cada um. */
export async function listarServicos(filtro: { tipo?: TipoServico } = {}) {
  const servicos = await db.servico.findMany({
    where: { tipo: filtro.tipo },
    include: { _count: { select: { projetos: true, mensalidades: true } } },
    orderBy: [{ tipo: "asc" }, { nome: "asc" }],
  });
  return servicos.map(({ _count, ...servico }) => ({
    ...servico,
    totalProjetos: _count.projetos,
    totalMensalidades: _count.mensalidades,
  }));
}
export type ServicoListado = Awaited<ReturnType<typeof listarServicos>>[number];

export async function buscarServico(id: string) {
  const servico = await db.servico.findUnique({ where: { id } });
  if (!servico) throw new NaoEncontrado("Serviço");
  return servico;
}

export async function listarOpcoesDeServicos() {
  return db.servico.findMany({
    select: { id: true, nome: true, tipo: true, precoPadrao: true },
    orderBy: { nome: "asc" },
  });
}

export async function criarServico(dados: ServicoInput) {
  return db.servico.create({ data: dados });
}

export async function atualizarServico(id: string, dados: ServicoInput) {
  await buscarServico(id);
  return db.servico.update({ where: { id }, data: dados });
}

/** Muda só o preço padrão. Projetos e mensalidades já criados guardam o próprio valor. */
export async function alterarPrecoServico(id: string, precoPadrao: number) {
  await buscarServico(id);
  return db.servico.update({ where: { id }, data: { precoPadrao } });
}

/** Bloqueia se houver projetos usando o serviço (mensalidades só perdem o vínculo). */
export async function excluirServico(id: string) {
  await buscarServico(id);
  const projetos = await db.projeto.count({ where: { servicoId: id } });
  if (projetos > 0) {
    throw new ErroDeNegocio(
      `Este serviço está em ${projetos} projeto(s) e não pode ser excluído.`,
      409,
    );
  }
  await db.servico.delete({ where: { id } });
}
