import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { formatarMoeda } from "@/lib/dinheiro";
import type { VendaInput } from "@/lib/validations";
import { eventoNaLinhaDoTempo } from "./atividades";
import { ErroDeNegocio, NaoEncontrado } from "./erros";

/**
 * Registra tudo o que foi vendido a um cliente de uma vez.
 * Cada serviço do catálogo vira o registro certo conforme o tipo:
 *   - pontual (site, landing page...)  -> Projeto "em andamento"
 *   - mensal  (GMN, manutenção...)      -> Mensalidade ativa (entra no MRR)
 *
 * Usa transação: ou grava todos os itens, ou nenhum.
 */
export async function registrarVenda(dados: VendaInput) {
  const cliente = await db.cliente.findUnique({
    where: { id: dados.clienteId },
    select: { id: true, nome: true, empresa: true, status: true, clienteDesde: true },
  });
  if (!cliente) throw new NaoEncontrado("Cliente");

  const ids = [...new Set(dados.itens.map((i) => i.servicoId))];
  if (ids.length !== dados.itens.length) {
    throw new ErroDeNegocio("O mesmo serviço foi marcado duas vezes");
  }
  const servicos = await db.servico.findMany({ where: { id: { in: ids } } });
  if (servicos.length !== ids.length) throw new NaoEncontrado("Serviço");
  const porId = new Map(servicos.map((s) => [s.id, s]));
  const nomeCliente = cliente.empresa ?? cliente.nome;

  const operacoes: Prisma.PrismaPromise<unknown>[] = dados.itens.map((item) => {
    const servico = porId.get(item.servicoId)!;
    if (servico.tipo === "mensal") {
      return db.mensalidade.create({
        data: {
          clienteId: cliente.id,
          servicoId: servico.id,
          descricao: servico.nome,
          valorMensal: item.valor,
          diaVencimento: dados.diaVencimento,
          inicio: dados.inicio,
        },
      });
    }
    return db.projeto.create({
      data: {
        clienteId: cliente.id,
        servicoId: servico.id,
        titulo: `${servico.nome} — ${nomeCliente}`,
        status: "em_andamento",
        dataInicio: dados.inicio,
        valor: item.valor,
      },
    });
  });

  // Fechou negócio com um prospect: ele passa a ser cliente ativo.
  if (cliente.status === "prospect") {
    operacoes.push(
      db.cliente.update({
        where: { id: cliente.id },
        data: { status: "ativo", clienteDesde: cliente.clienteDesde ?? dados.inicio },
      }),
    );
  }

  const mensais = dados.itens.filter((i) => porId.get(i.servicoId)!.tipo === "mensal");

  // Fica registrado na linha do tempo do cliente, na mesma transação.
  const resumo = dados.itens
    .map((i) => {
      const s = porId.get(i.servicoId)!;
      return `${s.nome} (${formatarMoeda(i.valor)}${s.tipo === "mensal" ? "/mês" : ""})`;
    })
    .join(", ");
  operacoes.push(eventoNaLinhaDoTempo(cliente.id, `Venda registrada: ${resumo}`));

  await db.$transaction(operacoes);

  return {
    projetosCriados: dados.itens.length - mensais.length,
    mensalidadesCriadas: mensais.length,
    totalPontual: dados.itens
      .filter((i) => porId.get(i.servicoId)!.tipo === "pontual")
      .reduce((s, i) => s + i.valor, 0),
    totalMensal: mensais.reduce((s, i) => s + i.valor, 0),
  };
}
