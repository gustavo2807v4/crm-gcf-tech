import "server-only";
import { db } from "@/lib/db";
import {
  fimDoMes,
  formatarMesCurto,
  inicioDoMes,
  paraISO,
  somarDias,
  somarMeses,
  vencimentoNoMes,
} from "@/lib/datas";
import { proximosVencimentos, resumoCobrancas } from "./mensalidades";
import { resumoFunil } from "./oportunidades";
import { hojeDaRequisicao } from "./relogio";

type ContratoRecorrente = {
  status: "ativa" | "cancelada";
  inicio: Date;
  fim: Date | null;
  valorMensal: number;
  diaVencimento: number;
};

/**
 * A REGRA do MRR, num lugar só: um contrato conta numa data se já começou
 * e ainda não terminou. Sem `fim`, vale o status atual.
 */
export function contratoVigenteEm(m: ContratoRecorrente, data: Date): boolean {
  if (m.inicio > data) return false;
  if (m.fim) return m.fim >= data;
  return m.status === "ativa";
}

function somarMRR(contratos: ContratoRecorrente[], data: Date) {
  return contratos
    .filter((m) => contratoVigenteEm(m, data))
    .reduce((soma, m) => soma + m.valorMensal, 0);
}

/** MRR (receita recorrente mensal), em centavos, numa data (padrão: hoje). */
export async function calcularMRR(data?: Date) {
  const referencia = data ?? (await hojeDaRequisicao());
  const contratos = await db.mensalidade.findMany();
  return somarMRR(contratos, referencia);
}

/**
 * MRR mês a mês. Para meses passados usa o último dia do mês; para o mês
 * atual, hoje. Calculado a partir de `inicio`/`fim` — sem tabela de histórico.
 */
export async function historicoMRR(meses = 12) {
  const referencia = await hojeDaRequisicao();
  const contratos = await db.mensalidade.findMany();
  const mesAtual = inicioDoMes(referencia);

  return Array.from({ length: meses }, (_, i) => {
    const mes = somarMeses(mesAtual, i - (meses - 1));
    const fim = fimDoMes(mes);
    const data = fim > referencia ? referencia : fim;
    return {
      mes: paraISO(mes).slice(0, 7), // "2026-10"
      rotulo: formatarMesCurto(mes), // "out/26"
      mrr: somarMRR(contratos, data),
    };
  });
}

/**
 * Faturamento PREVISTO do mês = mensalidades que vencem no mês enquanto
 * vigentes + projetos entregues no mês. (Não sabemos se foi pago: não há
 * tabela de pagamentos ainda.)
 */
export async function faturamentoDoMes(mesReferencia?: Date) {
  const referencia = mesReferencia ?? (await hojeDaRequisicao());
  const inicio = inicioDoMes(referencia);
  const fim = fimDoMes(referencia);

  const [contratos, entregues] = await Promise.all([
    db.mensalidade.findMany(),
    db.projeto.findMany({
      where: { status: "entregue", dataEntrega: { gte: inicio, lte: fim } },
      include: { cliente: { select: { id: true, nome: true, empresa: true } } },
      orderBy: { dataEntrega: "asc" },
    }),
  ]);

  const recorrente = contratos
    .filter((m) => contratoVigenteEm(m, vencimentoNoMes(m.diaVencimento, inicio)))
    .reduce((soma, m) => soma + m.valorMensal, 0);
  const projetos = entregues.reduce((soma, p) => soma + p.valor, 0);

  return {
    mes: paraISO(inicio).slice(0, 7),
    recorrente,
    projetos,
    total: recorrente + projetos,
    projetosEntregues: entregues,
  };
}

/**
 * De onde vem o MRR: soma das mensalidades vigentes hoje, agrupadas por
 * serviço (as sem serviço vinculado entram pela descrição).
 */
export async function mrrPorServico() {
  const referencia = await hojeDaRequisicao();
  const contratos = await db.mensalidade.findMany({ include: { servico: { select: { nome: true } } } });

  const grupos = new Map<string, { nome: string; mrr: number; contratos: number }>();
  for (const m of contratos.filter((c) => contratoVigenteEm(c, referencia))) {
    const nome = m.servico?.nome ?? m.descricao;
    const grupo = grupos.get(nome) ?? { nome, mrr: 0, contratos: 0 };
    grupo.mrr += m.valorMensal;
    grupo.contratos += 1;
    grupos.set(nome, grupo);
  }
  return [...grupos.values()].sort((a, b) => b.mrr - a.mrr);
}

/** Projetos em andamento, mais antigos primeiro (os que pedem mais atenção). */
export async function projetosAtivos(limite = 5) {
  return db.projeto.findMany({
    where: { status: "em_andamento" },
    include: {
      cliente: { select: { id: true, nome: true, empresa: true } },
      servico: { select: { nome: true } },
    },
    orderBy: [{ dataInicio: "asc" }, { criadoEm: "asc" }],
    take: limite,
  });
}

/** Tudo o que a Visão Geral mostra, numa chamada. */
export async function resumoGeral() {
  const referencia = await hojeDaRequisicao();
  const [
    mrr,
    clientesAtivos,
    clientesNovosNoMes,
    projetosEmAndamento,
    valorEmAndamento,
    faturamento,
    historico,
    vencimentos,
    porServico,
    ativos,
    funil,
    cobrancas,
  ] = await Promise.all([
    calcularMRR(referencia),
    db.cliente.count({ where: { status: "ativo" } }),
    db.cliente.count({ where: { clienteDesde: { gte: inicioDoMes(referencia) } } }),
    db.projeto.count({ where: { status: "em_andamento" } }),
    db.projeto.aggregate({ where: { status: "em_andamento" }, _sum: { valor: true } }),
    faturamentoDoMes(referencia),
    historicoMRR(12),
    proximosVencimentos(30),
    mrrPorServico(),
    projetosAtivos(5),
    resumoFunil(),
    resumoCobrancas(),
  ]);

  const mrrMesAnterior = historico.at(-2)?.mrr ?? 0;
  const mrrHaUmAno = historico[0]?.mrr ?? 0;
  // Clientes com pelo menos uma mensalidade vigente = quem gera o MRR.
  const contratos = await db.mensalidade.findMany();
  const pagantes = new Set(
    contratos.filter((m) => contratoVigenteEm(m, referencia)).map((m) => m.clienteId),
  ).size;

  return {
    mrr,
    variacaoMRR: mrr - mrrMesAnterior,
    /** Crescimento do MRR em 12 meses, em % (null se começou do zero). */
    crescimentoAnual: mrrHaUmAno > 0 ? ((mrr - mrrHaUmAno) / mrrHaUmAno) * 100 : null,
    /** Receita anual recorrente (MRR × 12). */
    arr: mrr * 12,
    clientesAtivos,
    clientesNovosNoMes,
    clientesPagantes: pagantes,
    /** MRR médio por cliente pagante. */
    ticketMedio: pagantes > 0 ? Math.round(mrr / pagantes) : 0,
    projetosEmAndamento,
    /** Soma do valor dos projetos em andamento (a receitar quando entregar). */
    valorEmAndamento: valorEmAndamento._sum.valor ?? 0,
    faturamento,
    historicoMRR: historico,
    proximosVencimentos: vencimentos,
    mrrPorServico: porServico,
    projetosAtivos: ativos,
    /** Funil de vendas: pipeline, previsão, conversão. */
    funil,
    /** Mensalidades do mês: recebido, em atraso, a vencer. */
    cobrancas: {
      recebido: cobrancas.recebido,
      emAtraso: cobrancas.emAtraso,
      aVencer: cobrancas.aVencer,
      quantidadeAtrasadas: cobrancas.quantidadeAtrasadas,
    },
  };
}

/**
 * Saúde da receita recorrente (estilo Baremetrics), mês a mês:
 *  - novo:      MRR de contratos que COMEÇARAM no mês;
 *  - cancelado: MRR de contratos que TERMINARAM no mês (churn);
 *  - churn %:   cancelado ÷ MRR no início do mês.
 * LTV = ticket médio ÷ churn médio: quanto um cliente rende enquanto fica.
 * (Reajustes de valor não entram: o sistema guarda só o valor atual.)
 */
export async function saudeRecorrente(meses = 6) {
  const referencia = await hojeDaRequisicao();
  const contratos = await db.mensalidade.findMany();
  const mesAtual = inicioDoMes(referencia);

  const porMes = Array.from({ length: meses }, (_, i) => {
    const inicio = somarMeses(mesAtual, i - (meses - 1));
    const fim = fimDoMes(inicio) > referencia ? referencia : fimDoMes(inicio);
    const noMes = (data: Date | null) => !!data && data >= inicio && data <= fim;
    const mrrInicial = somarMRR(contratos, somarDias(inicio, -1));
    const novo = contratos.filter((c) => noMes(c.inicio)).reduce((s, c) => s + c.valorMensal, 0);
    const cancelado = contratos.filter((c) => noMes(c.fim)).reduce((s, c) => s + c.valorMensal, 0);
    return {
      mes: paraISO(inicio).slice(0, 7),
      rotulo: formatarMesCurto(inicio),
      mrrInicial,
      novo,
      cancelado,
      liquido: novo - cancelado,
      churn: mrrInicial > 0 ? cancelado / mrrInicial : 0,
    };
  });

  // Churn médio dos últimos 3 meses: suaviza um mês atípico.
  const recentes = porMes.slice(-3);
  const churnMedio = recentes.reduce((s, m) => s + m.churn, 0) / recentes.length;

  const mrr = somarMRR(contratos, referencia);
  const pagantes = new Set(contratos.filter((c) => contratoVigenteEm(c, referencia)).map((c) => c.clienteId)).size;
  const ticketMedio = pagantes > 0 ? mrr / pagantes : 0;

  return {
    porMes,
    /** Fração do MRR perdida por mês (0,02 = 2%). */
    churnMedio,
    /** null quando não houve cancelamentos (o LTV seria "infinito"). */
    // Estimativa: arredonda para reais inteiros (centavos dariam falsa precisão).
    ltv: churnMedio > 0 ? Math.round(ticketMedio / churnMedio / 100) * 100 : null,
    /** Meses que um cliente fica, em média (1 ÷ churn). */
    vidaMediaMeses: churnMedio > 0 ? Math.round(1 / churnMedio) : null,
  };
}
