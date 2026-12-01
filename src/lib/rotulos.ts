import type {
  EtapaFunil,
  StatusCliente,
  StatusMensalidade,
  StatusProjeto,
  TipoAtividade,
  TipoServico,
} from "@/generated/prisma/enums";

/**
 * Textos de tela para os valores dos enums. O banco guarda "em_andamento";
 * a tela mostra "Em andamento". Fica num lugar só para não espalhar strings.
 */

export const ROTULO_STATUS_CLIENTE: Record<StatusCliente, string> = {
  prospect: "Prospect",
  ativo: "Ativo",
  pausado: "Pausado",
  encerrado: "Encerrado",
};

export const ROTULO_TIPO_SERVICO: Record<TipoServico, string> = {
  pontual: "Pontual",
  mensal: "Mensal",
};

export const ROTULO_STATUS_PROJETO: Record<StatusProjeto, string> = {
  em_andamento: "Em andamento",
  entregue: "Entregue",
  pausado: "Pausado",
};

export const ROTULO_STATUS_MENSALIDADE: Record<StatusMensalidade, string> = {
  ativa: "Ativa",
  cancelada: "Cancelada",
};

// ---------- Relacionamento ----------

export const ROTULO_TIPO_ATIVIDADE: Record<TipoAtividade, string> = {
  nota: "Nota",
  ligacao: "Ligação",
  whatsapp: "WhatsApp",
  email: "E-mail",
  reuniao: "Reunião",
  sistema: "Sistema",
};

// ---------- Funil de vendas ----------

export const ROTULO_ETAPA: Record<EtapaFunil, string> = {
  lead: "Lead",
  contato: "Contato feito",
  proposta: "Proposta enviada",
  negociacao: "Negociação",
  ganho: "Ganho",
  perdido: "Perdido",
};

/** Etapas em que o negócio ainda está em aberto, na ordem do funil. */
export const ETAPAS_ABERTAS = ["lead", "contato", "proposta", "negociacao"] as const satisfies EtapaFunil[];

/**
 * Chance de fechar em cada etapa (como no Pipedrive). Serve para a
 * "previsão ponderada": R$ 10 mil em Proposta (50%) contam R$ 5 mil.
 */
export const PROBABILIDADE_ETAPA: Record<EtapaFunil, number> = {
  lead: 0.1,
  contato: 0.25,
  proposta: 0.5,
  negociacao: 0.75,
  ganho: 1,
  perdido: 0,
};

/** Sugestões de origem (o campo aceita qualquer texto). */
export const ORIGENS = ["Instagram", "Indicação", "Google", "WhatsApp", "Site", "LinkedIn", "Outro"];

/** Sugestões de motivo de perda — saber POR QUE perde é o que ensina a vender melhor. */
export const MOTIVOS_PERDA = [
  "Preço",
  "Parou de responder",
  "Fechou com concorrente",
  "Sem orçamento agora",
  "Não era o momento",
  "Outro",
];

/** Tom visual de cada status (ver components/status-badge.tsx). */
export type Tom = "positivo" | "neutro" | "atencao" | "inativo" | "info";

export const TOM_STATUS: Record<string, Tom> = {
  ativo: "positivo",
  ativa: "positivo",
  entregue: "positivo",
  prospect: "info",
  em_andamento: "info",
  pausado: "atencao",
  encerrado: "inativo",
  cancelada: "inativo",
  ganho: "positivo",
  perdido: "inativo",
};
