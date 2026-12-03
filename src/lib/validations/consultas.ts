import { z } from "zod";
import {
  EtapaFunil,
  StatusCliente,
  StatusMensalidade,
  StatusProjeto,
  TipoServico,
} from "@/generated/prisma/enums";
import { paraData } from "@/lib/datas";

/**
 * Parâmetros de CONSULTA (filtros). Usados pela query string da API e pelas
 * ferramentas do assistente. Os `.describe()` viram a documentação que o
 * modelo de IA lê para saber como chamar cada ferramenta.
 */

const vazio = (v: unknown) => (v === "" || v === null ? undefined : v);
const opcional = <T extends z.ZodType>(schema: T) => z.preprocess(vazio, schema.optional());

export const filtroClientesSchema = z.object({
  busca: opcional(z.string().trim()).describe("Texto para procurar em nome, empresa, segmento ou e-mail"),
  status: opcional(z.enum(StatusCliente)).describe("Filtra pelo status do cliente"),
});

export const filtroServicosSchema = z.object({
  tipo: opcional(z.enum(TipoServico)).describe("pontual (projeto único) ou mensal (recorrente)"),
});

export const filtroProjetosSchema = z.object({
  status: opcional(z.enum(StatusProjeto)).describe("Filtra pelo status do projeto"),
  clienteId: opcional(z.string()).describe("ID do cliente (obtenha com listar_clientes)"),
  busca: opcional(z.string().trim()).describe("Texto para procurar no título do projeto"),
});

export const filtroMensalidadesSchema = z.object({
  status: opcional(z.enum(StatusMensalidade)).describe("ativa ou cancelada"),
  clienteId: opcional(z.string()).describe("ID do cliente (obtenha com listar_clientes)"),
});

export const filtroOportunidadesSchema = z.object({
  etapa: opcional(z.enum(EtapaFunil)).describe(
    "Etapa do funil: lead, contato, proposta, negociacao (abertas), ganho ou perdido",
  ),
  clienteId: opcional(z.string()).describe("ID do cliente (obtenha com listar_clientes)"),
  busca: opcional(z.string().trim()).describe("Texto para procurar no título ou no nome do cliente"),
  apenasRecentes: opcional(z.stringbool().or(z.boolean())).describe(
    "true = abertas + fechadas (ganhas/perdidas) nos últimos 30 dias, como no quadro do funil",
  ),
});

export const filtroAtividadesSchema = z.object({
  clienteId: opcional(z.string()).describe("ID do cliente (obtenha com listar_clientes). Vazio = de todos"),
  limite: z.coerce.number().int().min(1).max(500).default(50).describe("Quantos registros, do mais recente para trás"),
});

export const filtroTarefasSchema = z.object({
  clienteId: opcional(z.string()).describe("ID do cliente (obtenha com listar_clientes)"),
  situacao: z
    .enum(["pendentes", "concluidas", "todas"])
    .default("pendentes")
    .describe("pendentes (padrão), concluidas (últimos 7 dias) ou todas"),
});

export const filtroAnotacoesSchema = z.object({
  tipo: opcional(z.enum(["lembrete", "ideia"])).describe("lembrete (algo para fazer) ou ideia; vazio = os dois"),
  situacao: z
    .enum(["pendentes", "concluidas", "todas"])
    .default("pendentes")
    .describe("pendentes (padrão), concluidas (feitas/arquivadas nos últimos 30 dias) ou todas"),
  busca: opcional(z.string()).describe("Procura no texto da anotação"),
});

export const consultaMRRSchema = z.object({
  data: opcional(
    z.string().regex(/^\d{4}-\d{2}-\d{2}$/).transform(paraData),
  ).describe("Data AAAA-MM-DD para calcular o MRR naquele dia (padrão: hoje)"),
});

export const consultaHistoricoSchema = z.object({
  meses: z.coerce.number().int().min(1).max(36).default(12).describe("Quantos meses para trás (1 a 36)"),
});

export const consultaFaturamentoSchema = z.object({
  mes: opcional(
    z.string().regex(/^\d{4}-\d{2}$/, "Use AAAA-MM").transform((m) => paraData(`${m}-01`)),
  ).describe("Mês AAAA-MM (padrão: mês atual)"),
});

export const consultaVencimentosSchema = z.object({
  dias: z.coerce.number().int().min(0).max(365).default(30).describe("Janela em dias a partir de hoje"),
});

export const idSchema = z.object({
  id: z.string().min(1).describe("ID do registro"),
});

export const statusProjetoSchema = z.object({ status: z.enum(StatusProjeto) });
export const statusMensalidadeSchema = z.object({ status: z.enum(StatusMensalidade) });
