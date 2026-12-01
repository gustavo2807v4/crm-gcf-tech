import "server-only";
import { db } from "@/lib/db";
import type { StatusMensalidade } from "@/generated/prisma/enums";
import { diferencaEmDias, hoje, inicioDoMes, paraData, proximoVencimento, somarDias, somarMeses, vencimentoNoMes } from "@/lib/datas";
import { contratoVigenteEm } from "./metricas";
import { hojeDaRequisicao } from "./relogio";
import type { MensalidadeInput } from "@/lib/validations";
import { ErroDeNegocio, NaoEncontrado } from "./erros";

export type FiltroMensalidades = {
  status?: StatusMensalidade;
  clienteId?: string;
};

const relacoes = {
  cliente: { select: { id: true, nome: true, empresa: true } },
  servico: { select: { id: true, nome: true } },
} as const;

/**
 * Contratos recorrentes. Para os ativos, calcula a próxima data de
 * vencimento e quantos dias faltam.
 */
export async function listarMensalidades(filtro: FiltroMensalidades = {}) {
  const referencia = await hojeDaRequisicao();
  const mensalidades = await db.mensalidade.findMany({
    where: { status: filtro.status, clienteId: filtro.clienteId },
    include: {
      ...relacoes,
      pagamentos: {
        where: { competencia: { gte: inicioDoControle() } },
        select: { competencia: true, pagoEm: true, valor: true },
      },
    },
    orderBy: [{ status: "asc" }, { diaVencimento: "asc" }],
  });

  return mensalidades.map(({ pagamentos, ...m }) => {
    const cobranca = situacaoDaCobranca(m, pagamentos, referencia);
    if (m.status !== "ativa") return { ...m, cobranca, proximoVencimento: null, diasParaVencer: null };
    let vencimento = proximoVencimento(m.diaVencimento, maior(referencia, m.inicio));
    // Já pago: o vencimento deste mês está resolvido, o próximo é o do mês seguinte.
    if (cobranca?.situacao === "paga" && vencimento.getTime() === cobranca.vencimento.getTime()) {
      vencimento = proximoVencimento(m.diaVencimento, somarDias(vencimento, 1));
    }
    // Contrato com prazo que termina antes do próximo vencimento: não há mais cobrança.
    if (m.fim && vencimento > m.fim) {
      return { ...m, cobranca, proximoVencimento: null, diasParaVencer: null };
    }
    return {
      ...m,
      cobranca,
      proximoVencimento: vencimento,
      diasParaVencer: diferencaEmDias(referencia, vencimento),
    };
  });
}
export type MensalidadeListada = Awaited<ReturnType<typeof listarMensalidades>>[number];

/** Mensalidades ativas que vencem nos próximos `dias` dias, da mais próxima à mais distante. */
export async function proximosVencimentos(dias = 30) {
  const ativas = await listarMensalidades({ status: "ativa" });
  return ativas
    .filter((m) => m.diasParaVencer !== null && m.diasParaVencer <= dias)
    .sort((a, b) => a.diasParaVencer! - b.diasParaVencer!);
}

export async function buscarMensalidade(id: string) {
  const mensalidade = await db.mensalidade.findUnique({ where: { id }, include: relacoes });
  if (!mensalidade) throw new NaoEncontrado("Mensalidade");
  return mensalidade;
}

export async function criarMensalidade(dados: MensalidadeInput) {
  return db.mensalidade.create({ data: comFimCoerente(dados) });
}

export async function atualizarMensalidade(id: string, dados: MensalidadeInput) {
  await buscarMensalidade(id);
  return db.mensalidade.update({ where: { id }, data: comFimCoerente(dados) });
}

/**
 * Muda só o valor mensal (reajuste). Atenção: o histórico de MRR usa o valor
 * atual do contrato, então os meses passados também passam a mostrar o valor novo.
 */
export async function alterarValorMensalidade(id: string, valorMensal: number) {
  await buscarMensalidade(id);
  return db.mensalidade.update({ where: { id }, data: { valorMensal } });
}

/**
 * Ativar/cancelar com um clique. Cancelar grava fim = hoje; reativar
 * limpa o fim (o contrato volta a valer sem prazo).
 */
export async function alterarStatusMensalidade(id: string, status: StatusMensalidade) {
  const atual = await buscarMensalidade(id);
  if (atual.status === status) return atual;
  return db.mensalidade.update({
    where: { id },
    data: comFimCoerente({ status, fim: null }),
  });
}

export async function excluirMensalidade(id: string) {
  await buscarMensalidade(id);
  await db.mensalidade.delete({ where: { id } });
}

/**
 * Regra que mantém o histórico do MRR correto: cancelou sem informar
 * fim => fim = hoje. (Ativa com fim futuro é válido: contrato com prazo.)
 */
function comFimCoerente<T extends { status: StatusMensalidade; fim: Date | null }>(dados: T): T {
  if (dados.status === "cancelada" && !dados.fim) return { ...dados, fim: hoje() };
  return dados;
}

function maior(a: Date, b: Date) {
  return a > b ? a : b;
}

/**
 * A partir de que mês o sistema cobra (PAGAMENTOS_DESDE=AAAA-MM no .env).
 * Meses anteriores contam como acertados: você não registrou o que já
 * recebeu antes de existir este controle, e eles não podem virar "dívida".
 */
function inicioDoControle() {
  return paraData(`${process.env.PAGAMENTOS_DESDE ?? "2026-12"}-01`);
}

type Contrato = { status: StatusMensalidade; inicio: Date; fim: Date | null; diaVencimento: number; valorMensal: number };
type PagamentoDoContrato = { competencia: Date; pagoEm: Date; valor: number };

/** Meses (1º dia) em que o contrato teve cobrança vencendo até `ate`, desde o início do controle. */
function competenciasDevidas(m: Contrato, ate: Date) {
  const devidas: { competencia: Date; vencimento: Date }[] = [];
  let mes = maior(inicioDoMes(m.inicio), inicioDoControle());
  while (mes <= ate) {
    const vencimento = vencimentoNoMes(m.diaVencimento, mes);
    if (vencimento >= m.inicio && contratoVigenteEm(m, vencimento)) devidas.push({ competencia: mes, vencimento });
    mes = somarMeses(mes, 1);
  }
  return devidas;
}

/**
 * Situação da cobrança de um contrato:
 *  - atrasada: algum mês já venceu e não foi pago (mostra quantos e há quantos dias o mais antigo);
 *  - paga:     sem atrasos e o mês atual já foi pago;
 *  - a_vencer: sem atrasos e o mês atual ainda vai vencer.
 * null = não há cobrança neste mês (cancelado antes, ou começa depois).
 */
function situacaoDaCobranca(m: Contrato, pagamentos: PagamentoDoContrato[], referencia: Date) {
  const pagas = new Map(pagamentos.map((p) => [p.competencia.getTime(), p]));
  const devidas = competenciasDevidas(m, inicioDoMes(referencia));
  const emAtraso = devidas.filter((d) => d.vencimento < referencia && !pagas.has(d.competencia.getTime()));
  const doMes = devidas.find((d) => d.competencia.getTime() === inicioDoMes(referencia).getTime());
  const pagamentoDoMes = pagas.get(inicioDoMes(referencia).getTime());

  if (emAtraso.length > 0) {
    return {
      situacao: "atrasada" as const,
      vencimento: emAtraso[0].vencimento,
      mesesEmAtraso: emAtraso.length,
      valorEmAtraso: emAtraso.length * m.valorMensal,
      diasDeAtraso: diferencaEmDias(emAtraso[0].vencimento, referencia),
    };
  }
  if (pagamentoDoMes) return { situacao: "paga" as const, vencimento: doMes?.vencimento ?? pagamentoDoMes.competencia, ...pagamentoDoMes };
  if (doMes) return { situacao: "a_vencer" as const, vencimento: doMes.vencimento };
  return null;
}

/** Quita o mês mais antigo em aberto (atrasado ou o atual). */
export async function registrarPagamento(mensalidadeId: string, pagoEm?: Date) {
  const referencia = await hojeDaRequisicao();
  const m = await buscarMensalidade(mensalidadeId);
  const pagos = await db.pagamento.findMany({ where: { mensalidadeId }, select: { competencia: true } });
  const jaPagas = new Set(pagos.map((p) => p.competencia.getTime()));
  const emAberto = competenciasDevidas(m, inicioDoMes(referencia)).find((d) => !jaPagas.has(d.competencia.getTime()));
  if (!emAberto) throw new ErroDeNegocio("Não há mês em aberto para esta mensalidade.");

  return db.pagamento.create({
    data: { mensalidadeId, competencia: emAberto.competencia, valor: m.valorMensal, pagoEm: pagoEm ?? new Date() },
  });
}

/** Desfaz o último pagamento registrado (clique errado). */
export async function desfazerPagamento(mensalidadeId: string) {
  const ultimo = await db.pagamento.findFirst({ where: { mensalidadeId }, orderBy: { competencia: "desc" } });
  if (!ultimo) throw new ErroDeNegocio("Não há pagamento para desfazer.");
  await db.pagamento.delete({ where: { id: ultimo.id } });
}

/**
 * Cobranças: o que ENTROU no mês (pelo dia do pagamento), o que está em
 * atraso (todos os meses devidos e não pagos) e o que ainda vence no mês.
 */
export async function resumoCobrancas() {
  const referencia = await hojeDaRequisicao();
  const [contratos, pagosNoMes] = await Promise.all([
    listarMensalidades(),
    db.pagamento.aggregate({ where: { pagoEm: { gte: inicioDoMes(referencia) } }, _sum: { valor: true } }),
  ]);
  const atrasadas = contratos.filter((m) => m.cobranca?.situacao === "atrasada");
  const aVencer = contratos.filter((m) => m.cobranca?.situacao === "a_vencer");
  return {
    recebido: pagosNoMes._sum.valor ?? 0,
    emAtraso: atrasadas.reduce((t, m) => t + (m.cobranca?.situacao === "atrasada" ? m.cobranca.valorEmAtraso : 0), 0),
    aVencer: aVencer.reduce((t, m) => t + m.valorMensal, 0),
    quantidadeAtrasadas: atrasadas.length,
    atrasadas: atrasadas.map((m) => ({
      id: m.id,
      cliente: m.cliente,
      descricao: m.descricao,
      valorMensal: m.valorMensal,
      cobranca: m.cobranca,
    })),
  };
}
