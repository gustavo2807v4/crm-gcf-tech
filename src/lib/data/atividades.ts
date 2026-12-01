import "server-only";
import { db } from "@/lib/db";
import { hoje, paraISO } from "@/lib/datas";
import type { AtividadeInput } from "@/lib/validations";
import { ErroDeNegocio, NaoEncontrado } from "./erros";

/** Linha do tempo de um cliente (ou de todos), mais recente primeiro. */
export async function listarAtividades(filtro: { clienteId?: string; limite?: number } = {}) {
  return db.atividade.findMany({
    where: { clienteId: filtro.clienteId },
    include: { cliente: { select: { id: true, nome: true, empresa: true } } },
    orderBy: [{ data: "desc" }, { criadoEm: "desc" }],
    take: filtro.limite ?? 100,
  });
}
export type AtividadeListada = Awaited<ReturnType<typeof listarAtividades>>[number];

/**
 * "Quando aconteceu": se o dia escolhido é hoje (ou vazio), usa o momento
 * exato; se é outro dia ("liguei ontem"), usa o meio-dia daquele dia —
 * assim a ordem da linha do tempo continua fazendo sentido.
 */
function momentoDaAtividade(dia: Date | null, agora = new Date()) {
  if (!dia || paraISO(dia) === paraISO(hoje(agora))) return agora;
  return new Date(dia.getTime() + 15 * 3_600_000); // 12h em Brasília
}

/** Registra o contato e, se pedido, já agenda o próximo passo — tudo junto. */
export async function registrarAtividade(dados: AtividadeInput) {
  const cliente = await db.cliente.count({ where: { id: dados.clienteId } });
  if (!cliente) throw new NaoEncontrado("Cliente");

  const [atividade] = await db.$transaction([
    db.atividade.create({
      data: {
        clienteId: dados.clienteId,
        tipo: dados.tipo,
        descricao: dados.descricao,
        data: momentoDaAtividade(dados.data),
      },
    }),
    ...(dados.proximoPasso && dados.proximoPassoData
      ? [
          db.tarefa.create({
            data: { clienteId: dados.clienteId, titulo: dados.proximoPasso, vencimento: dados.proximoPassoData },
          }),
        ]
      : []),
  ]);
  return atividade;
}

export async function excluirAtividade(id: string) {
  const atividade = await db.atividade.findUnique({ where: { id } });
  if (!atividade) throw new NaoEncontrado("Atividade");
  // Os registros automáticos são o histórico do sistema: não se apagam.
  if (atividade.tipo === "sistema") throw new ErroDeNegocio("Registros automáticos não podem ser excluídos.");
  await db.atividade.delete({ where: { id } });
}

/**
 * Anotação automática na linha do tempo ("Movida para Proposta enviada").
 * Devolve a consulta SEM executar, para quem chama colocar dentro da
 * própria transação: ou salva a mudança e o registro, ou nenhum dos dois.
 */
export function eventoNaLinhaDoTempo(clienteId: string, descricao: string) {
  return db.atividade.create({ data: { clienteId, tipo: "sistema", descricao } });
}
