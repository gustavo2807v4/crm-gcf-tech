import "server-only";
import { db } from "@/lib/db";
import type { EtapaFunil } from "@/generated/prisma/enums";
import { diferencaEmDias, hoje, inicioDoMes, somarDias } from "@/lib/datas";
import { ETAPAS_ABERTAS, PROBABILIDADE_ETAPA, ROTULO_ETAPA } from "@/lib/rotulos";
import type { OportunidadeInput } from "@/lib/validations";
import { eventoNaLinhaDoTempo } from "./atividades";
import { NaoEncontrado } from "./erros";
import { hojeDaRequisicao } from "./relogio";

/** A partir de quantos dias na mesma etapa um negócio aberto é "parado". */
export const DIAS_PARADO = 14;
/** Ganhos/perdidos continuam no quadro por este tempo (depois só no histórico). */
export const DIAS_FECHADAS_NO_QUADRO = 30;
/** Janela das métricas de conversão e ciclo de venda. */
const DIAS_METRICAS = 90;

const ABERTAS = [...ETAPAS_ABERTAS] as EtapaFunil[];
const estaAberta = (etapa: EtapaFunil) => ABERTAS.includes(etapa);

export type FiltroOportunidades = {
  etapa?: EtapaFunil;
  clienteId?: string;
  /** Procura no título e no nome/empresa do cliente. */
  busca?: string;
  /** Abertas + fechadas nos últimos 30 dias (o que o quadro mostra). */
  apenasRecentes?: boolean;
};

const relacoes = {
  cliente: {
    select: {
      id: true,
      nome: true,
      empresa: true,
      whatsapp: true,
      status: true,
      // A próxima tarefa pendente do cliente = o "próximo passo" do negócio.
      tarefas: {
        where: { concluida: false },
        orderBy: { vencimento: "asc" },
        take: 1,
        select: { id: true, titulo: true, vencimento: true },
      },
    },
  },
} as const;

export async function listarOportunidades(filtro: FiltroOportunidades = {}) {
  const referencia = await hojeDaRequisicao();
  const busca = filtro.busca?.trim();

  const oportunidades = await db.oportunidade.findMany({
    where: {
      etapa: filtro.etapa,
      clienteId: filtro.clienteId,
      AND: [
        busca
          ? {
              OR: [
                { titulo: { contains: busca } },
                { cliente: { nome: { contains: busca } } },
                { cliente: { empresa: { contains: busca } } },
              ],
            }
          : {},
        filtro.apenasRecentes
          ? {
              OR: [
                { fechadaEm: null },
                { fechadaEm: { gte: somarDias(referencia, -DIAS_FECHADAS_NO_QUADRO) } },
              ],
            }
          : {},
      ],
    },
    include: relacoes,
    // Mais tempo na etapa primeiro: é o que pede atenção.
    orderBy: [{ etapaDesde: "asc" }],
  });

  return oportunidades.map((o) => {
    const diasNaEtapa = Math.max(0, diferencaEmDias(hoje(o.etapaDesde), referencia));
    const proximoPasso = o.cliente.tarefas[0] ?? null;
    return {
      ...o,
      /** Próxima tarefa pendente com este cliente (null = nenhuma agendada). */
      proximoPasso: proximoPasso && {
        ...proximoPasso,
        atrasado: proximoPasso.vencimento < referencia,
      },
      diasNaEtapa,
      parada: estaAberta(o.etapa) && diasNaEtapa >= DIAS_PARADO,
      /** Aberta e com a previsão de fechamento já no passado. */
      previsaoVencida: estaAberta(o.etapa) && !!o.previsaoFechamento && o.previsaoFechamento < referencia,
    };
  });
}
export type OportunidadeListada = Awaited<ReturnType<typeof listarOportunidades>>[number];

export async function buscarOportunidade(id: string) {
  const oportunidade = await db.oportunidade.findUnique({ where: { id }, include: relacoes });
  if (!oportunidade) throw new NaoEncontrado("Oportunidade");
  return oportunidade;
}

/**
 * Cliente já cadastrado (connect) ou contato novo (create, como prospect).
 * Tudo numa consulta só: ou cria os dois, ou nenhum.
 */
function clienteDaOportunidade(dados: OportunidadeInput) {
  if (dados.clienteId) return { connect: { id: dados.clienteId } };
  return {
    create: {
      nome: (dados.novoClienteNome ?? dados.novoClienteEmpresa)!,
      empresa: dados.novoClienteEmpresa,
      status: "prospect" as const,
    },
  };
}

/** Datas que acompanham a etapa: quando entrou nela e quando fechou. */
function datasDaEtapa(etapa: EtapaFunil, agora = new Date()) {
  return {
    etapaDesde: agora,
    fechadaEm: estaAberta(etapa) ? null : agora,
  };
}

function camposDoNegocio(dados: OportunidadeInput) {
  return {
    titulo: dados.titulo,
    etapa: dados.etapa,
    valor: dados.valor,
    valorMensal: dados.valorMensal,
    origem: dados.origem,
    previsaoFechamento: dados.previsaoFechamento,
    observacoes: dados.observacoes,
  };
}

export async function criarOportunidade(dados: OportunidadeInput) {
  // Transação "interativa" (com tx): precisamos do id do cliente — que pode
  // ter acabado de nascer — para anotar na linha do tempo dele.
  return db.$transaction(async (tx) => {
    const oportunidade = await tx.oportunidade.create({
      data: {
        ...camposDoNegocio(dados),
        ...datasDaEtapa(dados.etapa),
        cliente: clienteDaOportunidade(dados),
      },
    });
    await tx.atividade.create({
      data: {
        clienteId: oportunidade.clienteId,
        tipo: "sistema",
        descricao: `Nova oportunidade no funil: “${oportunidade.titulo}” (${ROTULO_ETAPA[oportunidade.etapa]})`,
      },
    });
    return oportunidade;
  });
}

export async function atualizarOportunidade(id: string, dados: OportunidadeInput) {
  const atual = await buscarOportunidade(id);
  return db.oportunidade.update({
    where: { id },
    data: {
      ...camposDoNegocio(dados),
      // Só "zera o relógio" da etapa se a etapa mudou de verdade.
      ...(atual.etapa !== dados.etapa ? datasDaEtapa(dados.etapa) : {}),
      cliente: clienteDaOportunidade(dados),
    },
  });
}

/** Kanban: troca a etapa. Perdido guarda o motivo; voltar a abrir limpa. */
export async function moverOportunidade(id: string, etapa: EtapaFunil, motivoPerda?: string | null) {
  const atual = await buscarOportunidade(id);
  if (atual.etapa === etapa) return atual;

  const motivo = etapa === "perdido" ? (motivoPerda ?? null) : null;
  const descricao =
    etapa === "ganho"
      ? `Oportunidade ganha: “${atual.titulo}” 🎉`
      : etapa === "perdido"
        ? `Oportunidade perdida: “${atual.titulo}”${motivo ? ` — motivo: ${motivo}` : ""}`
        : `“${atual.titulo}” movida de ${ROTULO_ETAPA[atual.etapa]} para ${ROTULO_ETAPA[etapa]}`;

  const [atualizada] = await db.$transaction([
    db.oportunidade.update({
      where: { id },
      data: { etapa, ...datasDaEtapa(etapa), motivoPerda: motivo },
    }),
    eventoNaLinhaDoTempo(atual.clienteId, descricao),
  ]);
  return atualizada;
}

export async function excluirOportunidade(id: string) {
  await buscarOportunidade(id);
  await db.oportunidade.delete({ where: { id } });
}

/** Números do funil: o que está em aberto, previsão e como você converte. */
export async function resumoFunil() {
  const referencia = await hojeDaRequisicao();
  const [abertas, fechadas] = await Promise.all([
    db.oportunidade.findMany({ where: { etapa: { in: ABERTAS } } }),
    db.oportunidade.findMany({
      where: { fechadaEm: { gte: somarDias(referencia, -DIAS_METRICAS) } },
    }),
  ]);

  const porEtapa = ETAPAS_ABERTAS.map((etapa) => {
    const daEtapa = abertas.filter((o) => o.etapa === etapa);
    return {
      etapa,
      quantidade: daEtapa.length,
      valor: daEtapa.reduce((soma, o) => soma + o.valor, 0),
      valorMensal: daEtapa.reduce((soma, o) => soma + o.valorMensal, 0),
    };
  });

  // Arredonda para reais inteiros: é uma estimativa, centavos dariam falsa precisão.
  const ponderar = (campo: "valor" | "valorMensal") =>
    Math.round(abertas.reduce((soma, o) => soma + o[campo] * PROBABILIDADE_ETAPA[o.etapa], 0) / 100) * 100;

  const ganhas = fechadas.filter((o) => o.etapa === "ganho");
  const perdidas = fechadas.filter((o) => o.etapa === "perdido");
  const ganhasNoMes = ganhas.filter((o) => o.fechadaEm! >= inicioDoMes(referencia));

  const motivos = new Map<string, number>();
  for (const o of perdidas) {
    const motivo = o.motivoPerda ?? "Sem motivo informado";
    motivos.set(motivo, (motivos.get(motivo) ?? 0) + 1);
  }

  return {
    porEtapa,
    abertas: abertas.length,
    /** Soma de tudo que está em aberto (sem ponderar). */
    pipeline: {
      valor: abertas.reduce((soma, o) => soma + o.valor, 0),
      valorMensal: abertas.reduce((soma, o) => soma + o.valorMensal, 0),
    },
    /** Valor × chance de fechar de cada etapa. */
    previsao: { valor: ponderar("valor"), valorMensal: ponderar("valorMensal") },
    paradas: abertas.filter((o) => diferencaEmDias(hoje(o.etapaDesde), referencia) >= DIAS_PARADO).length,
    ultimos90Dias: {
      ganhas: ganhas.length,
      perdidas: perdidas.length,
      /** % das fechadas que foram ganhas (null se nada fechou). */
      taxaConversao: ganhas.length + perdidas.length > 0 ? ganhas.length / (ganhas.length + perdidas.length) : null,
      /** Dias, em média, do cadastro até ganhar. */
      cicloMedioDias:
        ganhas.length > 0
          ? Math.round(
              ganhas.reduce((soma, o) => soma + diferencaEmDias(hoje(o.criadoEm), hoje(o.fechadaEm!)), 0) /
                ganhas.length,
            )
          : null,
      motivosPerda: [...motivos.entries()]
        .map(([motivo, quantidade]) => ({ motivo, quantidade }))
        .sort((a, b) => b.quantidade - a.quantidade),
    },
    ganhasNoMes: {
      quantidade: ganhasNoMes.length,
      valor: ganhasNoMes.reduce((soma, o) => soma + o.valor, 0),
      valorMensal: ganhasNoMes.reduce((soma, o) => soma + o.valorMensal, 0),
    },
  };
}
export type ResumoFunil = Awaited<ReturnType<typeof resumoFunil>>;
