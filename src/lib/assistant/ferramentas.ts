import "server-only";
import { z } from "zod";
import {
  buscarCliente,
  calcularMRR,
  faturamentoDoMes,
  historicoMRR,
  listarAnotacoes,
  listarAtividades,
  listarClientes,
  listarMensalidades,
  listarOportunidades,
  listarProjetos,
  listarServicos,
  listarTarefas,
  proximosVencimentos,
  resumoCobrancas,
  resumoFunil,
  resumoGeral,
  saudeRecorrente,
} from "@/lib/data";
import { ErroDeNegocio } from "@/lib/data/erros";
import { formatarMoeda } from "@/lib/dinheiro";
import {
  consultaFaturamentoSchema,
  consultaHistoricoSchema,
  consultaMRRSchema,
  consultaVencimentosSchema,
  filtroAnotacoesSchema,
  filtroAtividadesSchema,
  filtroClientesSchema,
  filtroMensalidadesSchema,
  filtroOportunidadesSchema,
  filtroProjetosSchema,
  filtroServicosSchema,
  filtroTarefasSchema,
  idSchema,
} from "@/lib/validations/consultas";

/**
 * CATÁLOGO DE FERRAMENTAS DO ASSISTENTE
 * =====================================
 * Cada ferramenta é uma função de lib/data com:
 *   - nome:       identificador que o modelo de IA usa para chamá-la;
 *   - descricao:  QUANDO usar (o modelo decide com base neste texto — capriche);
 *   - parametros: schema Zod, convertido em JSON Schema para o modelo;
 *   - executar:   a chamada real (parâmetros já validados).
 *
 * Por enquanto só CONSULTAS (somente leitura). Ao adicionar ferramentas que
 * alteram dados (criar cliente, cancelar mensalidade...), peça confirmação ao
 * usuário antes de executar — a IA pode entender errado o pedido.
 */

const NOTA_VALORES = 'Valores em dinheiro já vêm formatados em reais (ex.: "R$ 1.500,00"). Datas em ISO (UTC).';

type Ferramenta<S extends z.ZodType = z.ZodType> = {
  nome: string;
  descricao: string;
  parametros: S;
  executar: (args: z.output<S>) => Promise<unknown>;
};

// Função auxiliar só para o TypeScript inferir o tipo de `args` em cada uma.
const ferramenta = <S extends z.ZodType>(f: Ferramenta<S>) => f as unknown as Ferramenta;

const semParametros = z.object({});

export const FERRAMENTAS: Ferramenta[] = [
  ferramenta({
    nome: "resumo_geral",
    descricao: `Panorama do negócio: MRR, variação no mês, ticket médio, clientes ativos, projetos em andamento, faturamento do mês, histórico de MRR (12 meses), MRR por serviço, vencimentos dos próximos 30 dias e o resumo do funil de vendas. Use primeiro para perguntas gerais ("como estamos?"). ${NOTA_VALORES}`,
    parametros: semParametros,
    executar: async () => resumoParaIA(await resumoGeral()),
  }),
  ferramenta({
    nome: "listar_clientes",
    descricao: `Lista clientes com status, contato, nº de projetos e MRR de cada um. Use para achar o ID de um cliente pelo nome. ${NOTA_VALORES}`,
    parametros: filtroClientesSchema,
    executar: (args) => listarClientes(args),
  }),
  ferramenta({
    nome: "ver_cliente",
    descricao: `Ficha completa de um cliente: dados, observações, todos os projetos e mensalidades. ${NOTA_VALORES}`,
    parametros: idSchema,
    executar: ({ id }) => buscarCliente(id),
  }),
  ferramenta({
    nome: "listar_servicos",
    descricao: `Catálogo de serviços que a GCF Tech vende, com preço padrão e quantos projetos/contratos usam cada um. ${NOTA_VALORES}`,
    parametros: filtroServicosSchema,
    executar: (args) => listarServicos(args),
  }),
  ferramenta({
    nome: "listar_projetos",
    descricao: `Projetos (serviços entregues ou em andamento), com cliente, serviço, status, datas e valor. ${NOTA_VALORES}`,
    parametros: filtroProjetosSchema,
    executar: (args) => listarProjetos(args),
  }),
  ferramenta({
    nome: "listar_mensalidades",
    descricao: `Contratos recorrentes com valor mensal, dia de vencimento, próximo vencimento e dias até vencer. ${NOTA_VALORES}`,
    parametros: filtroMensalidadesSchema,
    executar: (args) => listarMensalidades(args),
  }),
  ferramenta({
    nome: "calcular_mrr",
    descricao: `MRR (receita recorrente mensal) hoje ou numa data passada. ${NOTA_VALORES}`,
    parametros: consultaMRRSchema,
    executar: async ({ data }) => ({ mrr: await calcularMRR(data) }),
  }),
  ferramenta({
    nome: "historico_mrr",
    descricao: `MRR mês a mês, para ver tendência de crescimento ou queda. ${NOTA_VALORES}`,
    parametros: consultaHistoricoSchema,
    executar: ({ meses }) => historicoMRR(meses),
  }),
  ferramenta({
    nome: "faturamento_do_mes",
    descricao: `Faturamento PREVISTO de um mês: mensalidades + projetos entregues no mês (não confirma pagamento). ${NOTA_VALORES}`,
    parametros: consultaFaturamentoSchema,
    executar: ({ mes }) => faturamentoDoMes(mes),
  }),
  ferramenta({
    nome: "listar_oportunidades",
    descricao: `Negócios do funil de vendas: título, cliente, etapa (lead, contato, proposta, negociacao, ganho, perdido), valor único e mensal estimados, origem, previsão de fechamento, dias parado na etapa e motivo de perda. Use para "o que está em negociação?", "o que está parado?" ou "por que perdi vendas?". ${NOTA_VALORES}`,
    parametros: filtroOportunidadesSchema,
    executar: (args) => listarOportunidades(args),
  }),
  ferramenta({
    nome: "resumo_funil",
    descricao: `Números do funil de vendas: quantidade e valor por etapa, pipeline aberto, previsão ponderada (valor × chance da etapa), negócios parados, taxa de conversão e ciclo médio de venda nos últimos 90 dias, motivos de perda e o que foi ganho no mês. ${NOTA_VALORES}`,
    parametros: semParametros,
    executar: () => resumoFunil(),
  }),
  ferramenta({
    nome: "listar_atividades",
    descricao: `Linha do tempo de relacionamento: ligações, WhatsApp, reuniões, e-mails, notas e eventos automáticos (oportunidade criada/movida, venda registrada), do mais recente para trás. Use para "quando falei com X pela última vez?" ou "o que aconteceu com esse cliente?". ${NOTA_VALORES}`,
    parametros: filtroAtividadesSchema,
    executar: (args) => listarAtividades(args),
  }),
  ferramenta({
    nome: "listar_tarefas",
    descricao: `Tarefas e follow-ups com data. diasParaVencer negativo = atrasada há N dias; 0 = hoje. Use para "o que tenho para fazer hoje?" ou "o que está atrasado?". ${NOTA_VALORES}`,
    parametros: filtroTarefasSchema,
    executar: (args) => listarTarefas(args),
  }),
  ferramenta({
    nome: "listar_anotacoes",
    descricao: `Bloco de notas do dono: lembretes ("preciso arrumar tal coisa no projeto X") e ideias de projeto, das mais novas para as mais antigas, com o projeto ligado (se houver). Use para "o que eu anotei?", "quais lembretes tenho?" ou "que ideias guardei?".`,
    parametros: filtroAnotacoesSchema,
    executar: (args) => listarAnotacoes(args),
  }),
  ferramenta({
    nome: "resumo_cobrancas",
    descricao: `Mensalidades do MÊS ATUAL: quanto já foi recebido, quanto está em atraso (com a lista de quem está atrasado e há quantos dias) e quanto ainda vence. Use para "quem está devendo?" ou "quanto já entrou este mês?". ${NOTA_VALORES}`,
    parametros: semParametros,
    executar: () => resumoCobrancas(),
  }),
  ferramenta({
    nome: "saude_recorrente",
    descricao: `Saúde da receita recorrente nos últimos 6 meses: MRR novo e cancelado por mês, churn (fração do MRR perdida por mês; 0,02 = 2%), churn médio, LTV (quanto um cliente rende enquanto fica) e vida média em meses. ${NOTA_VALORES}`,
    parametros: semParametros,
    executar: () => saudeRecorrente(),
  }),
  ferramenta({
    nome: "proximos_vencimentos",
    descricao: `Mensalidades ativas que vencem nos próximos N dias, da mais próxima à mais distante. ${NOTA_VALORES}`,
    parametros: consultaVencimentosSchema,
    executar: ({ dias }) => proximosVencimentos(dias),
  }),
];

/**
 * O resumo geral tem dezenas de campos com nomes parecidos (mrr, arr,
 * variacaoMRR...). No teste, a IA trocou o MRR pelo ARR. Para ela, mandamos
 * uma versão enxuta com nomes que não deixam dúvida — como explicar um
 * relatório para alguém novo na empresa.
 */
function resumoParaIA(r: Awaited<ReturnType<typeof resumoGeral>>) {
  const reais = formatarMoeda;
  return {
    mrr_hoje_receita_mensal: reais(r.mrr),
    mrr_variacao_vs_mes_anterior: reais(r.variacaoMRR),
    mrr_crescimento_em_12_meses_percentual: r.crescimentoAnual === null ? null : Math.round(r.crescimentoAnual),
    arr_receita_anual_igual_mrr_vezes_12: reais(r.arr),
    ticket_medio_por_cliente_por_mes: reais(r.ticketMedio),
    clientes_ativos: r.clientesAtivos,
    clientes_novos_no_mes: r.clientesNovosNoMes,
    clientes_com_mensalidade: r.clientesPagantes,
    receita_prevista_do_mes: {
      total: reais(r.faturamento.total),
      de_mensalidades: reais(r.faturamento.recorrente),
      de_projetos_entregues: reais(r.faturamento.projetos),
    },
    cobrancas_do_mes: {
      ja_recebido: reais(r.cobrancas.recebido),
      em_atraso: reais(r.cobrancas.emAtraso),
      mensalidades_atrasadas: r.cobrancas.quantidadeAtrasadas,
      ainda_a_vencer: reais(r.cobrancas.aVencer),
    },
    projetos_em_andamento: { quantidade: r.projetosEmAndamento, valor_a_receber_na_entrega: reais(r.valorEmAndamento) },
    funil_de_vendas: {
      negocios_abertos: r.funil.abertas,
      valor_unico_em_negociacao: reais(r.funil.pipeline.valor),
      valor_mensal_em_negociacao: reais(r.funil.pipeline.valorMensal),
      previsao_ponderada_unico: reais(r.funil.previsao.valor),
      previsao_ponderada_mensal: reais(r.funil.previsao.valorMensal),
      negocios_parados_14_dias_ou_mais: r.funil.paradas,
      taxa_de_conversao_90_dias_percentual:
        r.funil.ultimos90Dias.taxaConversao === null ? null : Math.round(r.funil.ultimos90Dias.taxaConversao * 100),
    },
    mrr_por_servico: r.mrrPorServico.map((s) => ({ servico: s.nome, mrr: reais(s.mrr), contratos: s.contratos })),
    historico_mrr_ultimos_12_meses: r.historicoMRR.map((h) => ({ mes: h.rotulo, mrr: reais(h.mrr) })),
    proximos_vencimentos: r.proximosVencimentos.slice(0, 10).map((m) => ({
      cliente: m.cliente.empresa ?? m.cliente.nome,
      servico: m.descricao,
      valor: reais(m.valorMensal),
      vence_em_dias: m.diasParaVencer,
    })),
  };
}

/**
 * Definições no formato que APIs de IA com "tool use" esperam:
 * { name, description, input_schema (JSON Schema) }.
 */
export function definicoesDasFerramentas() {
  return FERRAMENTAS.map((f) => ({
    name: f.nome,
    description: f.descricao,
    input_schema: z.toJSONSchema(f.parametros, { io: "input", unrepresentable: "any" }),
  }));
}

/**
 * Executa uma ferramenta pedida pelo modelo. Os argumentos vêm da IA, então
 * são validados como qualquer entrada externa.
 */
export async function executarFerramenta(nome: string, args: unknown) {
  const f = FERRAMENTAS.find((x) => x.nome === nome);
  if (!f) throw new ErroDeNegocio(`Ferramenta desconhecida: ${nome}`, 404);
  const resultado = await f.executar(f.parametros.parse(args ?? {}));
  // JSON ida e volta: datas viram texto ISO; depois, centavos viram "R$ ...".
  return emReais(JSON.parse(JSON.stringify(resultado)));
}

/**
 * Campos que guardam dinheiro (em centavos) nas respostas das ferramentas.
 * A IA recebe esses valores JÁ em reais ("R$ 8.040,00"): no teste, pedir
 * para ela converter centavos fez ela errar uma casa (R$ 80.480 em vez de
 * R$ 8.040). Conta quem faz é o código; a IA só lê e resume.
 */
const CAMPOS_DE_DINHEIRO = new Set([
  "valor", "valorMensal", "precoPadrao", "mrr", "variacaoMRR", "arr", "ticketMedio",
  "valorEmAndamento", "recorrente", "projetos", "total", "recebido", "emAtraso", "aVencer",
  "valorEmAtraso", "ltv", "novo", "cancelado", "liquido", "mrrInicial", "totalPontual", "totalMensal",
]);

function emReais(dado: unknown, campo?: string): unknown {
  if (typeof dado === "number" && campo && CAMPOS_DE_DINHEIRO.has(campo)) return formatarMoeda(dado);
  if (Array.isArray(dado)) return dado.map((item) => emReais(item));
  if (dado && typeof dado === "object") {
    return Object.fromEntries(Object.entries(dado).map(([chave, valor]) => [chave, emReais(valor, chave)]));
  }
  return dado;
}
