import "server-only";
import { db } from "@/lib/db";
import type { StatusCliente } from "@/generated/prisma/enums";
import type { ClienteInput } from "@/lib/validations";
import { ErroDeNegocio, NaoEncontrado } from "./erros";

export type FiltroClientes = {
  /** Procura em nome, empresa, segmento e e-mail. */
  busca?: string;
  status?: StatusCliente;
};

/** Lista clientes com contagem de projetos e o MRR de cada um. */
export async function listarClientes(filtro: FiltroClientes = {}) {
  const busca = filtro.busca?.trim();
  const clientes = await db.cliente.findMany({
    where: {
      status: filtro.status,
      OR: busca
        ? [
            { nome: { contains: busca } },
            { empresa: { contains: busca } },
            { segmento: { contains: busca } },
            { email: { contains: busca } },
          ]
        : undefined,
    },
    include: {
      projetos: { select: { servico: { select: { nome: true } } } },
      mensalidades: {
        where: { status: "ativa" },
        select: { valorMensal: true, descricao: true, servico: { select: { nome: true } } },
      },
    },
    orderBy: [{ empresa: "asc" }, { nome: "asc" }],
  });

  return clientes.map(({ mensalidades, projetos, ...cliente }) => ({
    ...cliente,
    totalProjetos: projetos.length,
    mrr: mensalidades.reduce((soma, m) => soma + m.valorMensal, 0),
    /** Nomes (sem repetição) de tudo o que o cliente contratou. */
    servicosContratados: [
      ...new Set([
        ...projetos.map((p) => p.servico.nome),
        ...mensalidades.map((m) => m.servico?.nome ?? m.descricao),
      ]),
    ],
  }));
}
export type ClienteListado = Awaited<ReturnType<typeof listarClientes>>[number];

/** Ficha completa: dados + projetos + mensalidades. */
export async function buscarCliente(id: string) {
  const cliente = await db.cliente.findUnique({
    where: { id },
    include: {
      projetos: {
        include: { servico: { select: { id: true, nome: true } } },
        orderBy: { criadoEm: "desc" },
      },
      mensalidades: {
        include: { servico: { select: { id: true, nome: true } } },
        orderBy: [{ status: "asc" }, { inicio: "desc" }],
      },
    },
  });
  if (!cliente) throw new NaoEncontrado("Cliente");
  return cliente;
}

/** Lista enxuta para preencher selects ("escolha o cliente"). */
export async function listarOpcoesDeClientes() {
  return db.cliente.findMany({
    select: { id: true, nome: true, empresa: true },
    orderBy: [{ empresa: "asc" }, { nome: "asc" }],
  });
}

export async function contarClientesPorStatus() {
  const grupos = await db.cliente.groupBy({ by: ["status"], _count: true });
  return Object.fromEntries(grupos.map((g) => [g.status, g._count])) as Partial<
    Record<StatusCliente, number>
  >;
}

export async function criarCliente(dados: ClienteInput) {
  return db.cliente.create({ data: dados });
}

export async function atualizarCliente(id: string, dados: ClienteInput) {
  await garantirQueExiste(id);
  return db.cliente.update({ where: { id }, data: dados });
}

/**
 * Só exclui cliente sem histórico. Com projetos/mensalidades, o certo é
 * mudar o status para "encerrado" — assim os números passados não mudam.
 */
export async function excluirCliente(id: string) {
  const cliente = await db.cliente.findUnique({
    where: { id },
    select: { _count: { select: { projetos: true, mensalidades: true } } },
  });
  if (!cliente) throw new NaoEncontrado("Cliente");

  const { projetos, mensalidades } = cliente._count;
  if (projetos > 0 || mensalidades > 0) {
    throw new ErroDeNegocio(
      `Este cliente tem ${projetos} projeto(s) e ${mensalidades} mensalidade(s). ` +
        `Exclua-os antes ou marque o cliente como "Encerrado".`,
      409,
    );
  }
  await db.cliente.delete({ where: { id } });
}

async function garantirQueExiste(id: string) {
  const existe = await db.cliente.count({ where: { id } });
  if (!existe) throw new NaoEncontrado("Cliente");
}
