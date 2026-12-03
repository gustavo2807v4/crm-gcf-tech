import { z } from "zod";
import {
  EtapaFunil,
  StatusCliente,
  StatusMensalidade,
  StatusProjeto,
  TipoServico,
} from "@/generated/prisma/enums";
import { paraData } from "@/lib/datas";
import { paraCentavos } from "@/lib/dinheiro";

/**
 * Schemas de entrada. São usados por DOIS caminhos:
 *  - formulários do painel (Server Actions): tudo chega como texto;
 *  - API REST (/api/...): chega JSON.
 * Por isso os campos aceitam os dois formatos e normalizam no final.
 */

const vazioParaNull = (v: unknown) =>
  v === undefined || v === null || (typeof v === "string" && v.trim() === "") ? null : v;

const textoOpcional = z.preprocess(vazioParaNull, z.string().trim().max(2000).nullable());

const textoObrigatorio = (campo: string) =>
  z.string({ error: `${campo} é obrigatório` }).trim().min(1, `${campo} é obrigatório`);

/** "YYYY-MM-DD" -> Date (meia-noite UTC). */
const dataISO = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida (use AAAA-MM-DD)")
  .transform(paraData);

const dataOpcional = z.preprocess(vazioParaNull, dataISO.nullable());

/**
 * Dinheiro: número = já em centavos (API); texto = reais digitados ("1.500,00").
 */
const centavos = z.preprocess(
  (v) => (typeof v === "string" ? (paraCentavos(v) ?? Number.NaN) : v),
  z
    .number({ error: "Valor inválido" })
    .int("Valor inválido")
    .nonnegative("Valor não pode ser negativo"),
);

const id = (campo: string) => textoObrigatorio(campo);

// ---------- Clientes ----------
export const clienteSchema = z.object({
  nome: textoObrigatorio("Nome"),
  empresa: textoOpcional,
  segmento: textoOpcional,
  whatsapp: textoOpcional,
  email: z.preprocess(vazioParaNull, z.email("E-mail inválido").nullable()),
  status: z.enum(StatusCliente).default("prospect"),
  clienteDesde: dataOpcional,
  observacoes: textoOpcional,
});
export type ClienteInput = z.infer<typeof clienteSchema>;

// ---------- Serviços ----------
export const servicoSchema = z.object({
  nome: textoObrigatorio("Nome"),
  descricao: textoOpcional,
  tipo: z.enum(TipoServico, { error: "Escolha o tipo" }),
  precoPadrao: centavos,
});
export type ServicoInput = z.infer<typeof servicoSchema>;
/** Só o preço — usado na edição rápida direto na tabela. */
export const precoServicoSchema = servicoSchema.pick({ precoPadrao: true });

// ---------- Projetos ----------
export const projetoSchema = z.object({
  titulo: textoObrigatorio("Título"),
  clienteId: id("Cliente"),
  servicoId: id("Serviço"),
  status: z.enum(StatusProjeto).default("em_andamento"),
  dataInicio: dataOpcional,
  dataEntrega: dataOpcional,
  valor: centavos,
  linkDoProjeto: z.preprocess(vazioParaNull, z.url("Link inválido").nullable()),
  observacoes: textoOpcional,
});
export type ProjetoInput = z.infer<typeof projetoSchema>;

// ---------- Mensalidades ----------
/** Só o valor — usado na edição rápida direto na tabela. */
export const valorMensalidadeSchema = z.object({ valorMensal: centavos });

export const mensalidadeSchema = z
  .object({
    clienteId: id("Cliente"),
    servicoId: z.preprocess(vazioParaNull, z.string().nullable()),
    descricao: textoObrigatorio("Descrição"),
    valorMensal: centavos,
    diaVencimento: z.coerce
      .number({ error: "Dia inválido" })
      .int()
      .min(1, "Dia entre 1 e 31")
      .max(31, "Dia entre 1 e 31"),
    status: z.enum(StatusMensalidade).default("ativa"),
    inicio: dataISO,
    fim: dataOpcional,
  })
  .refine((m) => !m.fim || m.fim >= m.inicio, {
    message: "Fim não pode ser antes do início",
    path: ["fim"],
  });
export type MensalidadeInput = z.infer<typeof mensalidadeSchema>;

// ---------- Venda (vários serviços de uma vez) ----------
/** O formulário manda os itens como JSON num campo escondido; a API manda array direto. */
const jsonOuValor = (v: unknown) => {
  if (typeof v !== "string") return v;
  try {
    return JSON.parse(v);
  } catch {
    return v;
  }
};

export const vendaSchema = z.object({
  clienteId: id("Cliente"),
  itens: z.preprocess(
    jsonOuValor,
    z
      .array(z.object({ servicoId: z.string().min(1), valor: centavos }), { error: "Itens inválidos" })
      .min(1, "Marque pelo menos um serviço"),
  ),
  /** Início dos projetos e das mensalidades criadas. */
  inicio: dataISO,
  /** Usado só pelos itens mensais. */
  diaVencimento: z.coerce
    .number({ error: "Dia inválido" })
    .int()
    .min(1, "Dia entre 1 e 31")
    .max(31, "Dia entre 1 e 31"),
});
export type VendaInput = z.infer<typeof vendaSchema>;

// ---------- Funil de vendas ----------
/** Dinheiro que pode ficar em branco (= R$ 0): no começo do funil nem sempre há valor. */
const centavosOuZero = z.preprocess((v) => vazioParaNull(v) ?? 0, centavos);

/**
 * Oportunidade. O cliente pode ser um já cadastrado (clienteId) OU um novo,
 * digitado na hora (novoClienteNome/novoClienteEmpresa) — que nasce como
 * prospect. Assim dá para registrar um lead em segundos.
 */
export const oportunidadeSchema = z
  .object({
    titulo: textoObrigatorio("Título"),
    clienteId: z.preprocess(vazioParaNull, z.string().nullable()),
    novoClienteNome: textoOpcional,
    novoClienteEmpresa: textoOpcional,
    etapa: z.enum(EtapaFunil).default("lead"),
    valor: centavosOuZero,
    valorMensal: centavosOuZero,
    origem: textoOpcional,
    previsaoFechamento: dataOpcional,
    observacoes: textoOpcional,
  })
  .refine((o) => o.clienteId || o.novoClienteNome || o.novoClienteEmpresa, {
    message: "Escolha um cliente ou digite o nome do novo contato",
    path: ["clienteId"],
  });
export type OportunidadeInput = z.infer<typeof oportunidadeSchema>;

/** Mudar de etapa (kanban). Perdido pode levar o motivo junto. */
export const moverOportunidadeSchema = z.object({
  etapa: z.enum(EtapaFunil, { error: "Etapa inválida" }),
  motivoPerda: textoOpcional.optional(),
});

// ---------- Relacionamento ----------
/**
 * Registro na linha do tempo. Pode já agendar o próximo passo (vira uma
 * tarefa) — o hábito que mais faz vender: nunca sair de um contato sem a
 * próxima ação marcada.
 */
export const atividadeSchema = z
  .object({
    clienteId: id("Cliente"),
    // "sistema" só o próprio CRM registra; pela tela/API, os tipos humanos.
    tipo: z.enum(["nota", "ligacao", "whatsapp", "email", "reuniao"], { error: "Escolha o tipo" }).default("nota"),
    descricao: textoObrigatorio("Descrição").max(5000),
    /** Dia em que aconteceu (vazio = agora). */
    data: dataOpcional,
    proximoPasso: textoOpcional,
    proximoPassoData: dataOpcional,
  })
  .refine((a) => !a.proximoPasso || a.proximoPassoData, {
    message: "Escolha a data do próximo passo",
    path: ["proximoPassoData"],
  });
export type AtividadeInput = z.infer<typeof atividadeSchema>;

export const tarefaSchema = z.object({
  titulo: textoObrigatorio("Título"),
  vencimento: dataISO,
  clienteId: z.preprocess(vazioParaNull, z.string().nullable()),
});
export type TarefaInput = z.infer<typeof tarefaSchema>;

/** Marcar/desmarcar como concluída. Aceita "true"/"false" (formulário) ou boolean (API). */
export const concluirTarefaSchema = z.object({
  concluida: z.union([z.boolean(), z.stringbool()]),
});

export const anotacaoSchema = z.object({
  texto: z.string().trim().min(1, "Escreva alguma coisa").max(5000, "Máximo de 5000 caracteres"),
  tipo: z.enum(["lembrete", "ideia"]),
  projetoId: z.preprocess(vazioParaNull, z.string().nullable()),
});
export type AnotacaoInput = z.infer<typeof anotacaoSchema>;

/**
 * Converte erros do Zod em { campo: "mensagem" } para mostrar embaixo
 * de cada input do formulário.
 */
export function errosPorCampo(erro: z.ZodError): Record<string, string> {
  const resultado: Record<string, string> = {};
  for (const issue of erro.issues) {
    const campo = String(issue.path[0] ?? "_");
    resultado[campo] ??= issue.message;
  }
  return resultado;
}
