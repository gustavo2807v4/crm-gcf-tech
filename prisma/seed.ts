/**
 * Dados de DEMONSTRAÇÃO (empresas fictícias), para prints e apresentações.
 * Rode com:  npm run demo   (cria/recria prisma/demo.db e sobe o painel nele)
 *
 * ⚠️ APAGA TUDO antes de recriar. Por isso só recria um banco com dados se
 * estiver no modo demo (PAINEL_DEMO=1, que o `npm run demo` liga) — o banco
 * real (prisma/dev.db) nunca é apagado por aqui. Num banco vazio ele roda.
 *
 * As datas são calculadas a partir de HOJE: o gráfico sempre mostra 12 meses
 * de crescimento, há vencimentos nos próximos dias e projeto entregue no mês.
 *
 * Este script roda fora do Next, então cria o próprio PrismaClient em vez
 * de importar src/lib/db.ts.
 */
import "dotenv/config";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../src/generated/prisma/client";
import type { EtapaFunil, StatusCliente, StatusProjeto, TipoAtividade, TipoServico } from "../src/generated/prisma/enums";
import { hoje, inicioDoMes, paraData, somarDias, somarMeses, vencimentoNoMes } from "../src/lib/datas";
import { ROTULO_ETAPA } from "../src/lib/rotulos";

const db = new PrismaClient({
  adapter: new PrismaBetterSqlite3({ url: process.env.DATABASE_URL! }),
});

const HOJE = hoje();
/** Dia `dia` do mês que foi há `n` meses. */
const mesesAtras = (n: number, dia = 10) => somarDias(inicioDoMes(somarMeses(HOJE, -n)), dia - 1);
/** Dia do mês daqui a `n` dias (para gerar vencimentos próximos). */
const diaDaquiA = (n: number) => somarDias(HOJE, n).getUTCDate();
/** Início do controle de pagamentos (o `npm run demo` usa 3 meses atrás). */
const CONTROLE = paraData(`${process.env.PAGAMENTOS_DESDE ?? "2026-12"}-01`);
const maiorData = (a: Date, b: Date) => (a > b ? a : b);
const reais = (valor: number) => valor * 100; // o banco guarda centavos

// ---------- Catálogo ----------
const SERVICOS = {
  site: { nome: "Site institucional", tipo: "pontual", preco: 2500, descricao: "Site de até 5 páginas, responsivo, com formulário de contato e SEO básico." },
  loja: { nome: "Loja online", tipo: "pontual", preco: 4500, descricao: "E-commerce com catálogo, carrinho, pagamento (Pix/cartão) e cálculo de frete." },
  landing: { nome: "Landing page", tipo: "pontual", preco: 1200, descricao: "Página única focada em conversão para campanhas." },
  automacao: { nome: "Automação de WhatsApp", tipo: "pontual", preco: 1800, descricao: "Fluxos de atendimento automático e integração com planilhas/CRM." },
  crm: { nome: "Implantação de CRM", tipo: "pontual", preco: 1500, descricao: "Configuração do CRM, funil de vendas, importação de contatos e treinamento." },
  manutencao: { nome: "Manutenção de site", tipo: "mensal", preco: 300, descricao: "Hospedagem, backups, atualizações e até 2h de ajustes por mês." },
  gmn: { nome: "Google Meu Negócio", tipo: "mensal", preco: 180, descricao: "Gestão do perfil: posts semanais, fotos, respostas a avaliações." },
  trafego: { nome: "Gestão de tráfego", tipo: "mensal", preco: 600, descricao: "Campanhas no Google Ads e Meta Ads (verba de mídia à parte)." },
  crmMensal: { nome: "CRM (mensalidade)", tipo: "mensal", preco: 150, descricao: "Acesso ao CRM, suporte e pequenos ajustes no funil." },
} as const satisfies Record<string, { nome: string; tipo: TipoServico; preco: number; descricao: string }>;
type ChaveServico = keyof typeof SERVICOS;

// ---------- Clientes fictícios ----------
type ProjetoDemo = {
  servico: ChaveServico;
  status: StatusProjeto;
  inicio: Date;
  entrega?: Date;
  valor?: number; // em reais; sem valor = preço do catálogo
};
type MensalidadeDemo = {
  servico: ChaveServico;
  inicio: Date;
  dia: number;
  valor?: number;
  fim?: Date; // com fim = contrato cancelado
};
/** Dias são contados para trás a partir de hoje (previsão: para a frente). */
type OportunidadeDemo = {
  titulo: string;
  etapa: EtapaFunil;
  valor?: number;
  mensal?: number;
  origem: string;
  criada: number; // há quantos dias entrou no funil
  naEtapa?: number; // há quantos dias está na etapa atual (padrão: desde que foi criada)
  fechada?: number; // ganho/perdido: há quantos dias fechou
  previsao?: number; // daqui a quantos dias deve fechar
  motivo?: string;
  observacoes?: string;
};
type ClienteDemo = {
  empresa: string;
  nome: string;
  segmento: string;
  status: StatusCliente;
  desde?: Date;
  observacoes?: string;
  projetos?: ProjetoDemo[];
  mensalidades?: MensalidadeDemo[];
  oportunidades?: OportunidadeDemo[];
  /** Quantos meses (os mais recentes já vencidos) o cliente está devendo. Padrão: em dia. */
  mesesDevendo?: number;
  atividades?: { tipo: Exclude<TipoAtividade, "sistema">; descricao: string; dias: number; hora?: number }[];
  /** em: daqui a quantos dias vence (negativo = atrasada). concluida: há quantos dias foi feita. */
  tarefas?: { titulo: string; em: number; concluida?: number }[];
};

/** Um momento no meio do dia, há `n` dias (data + hora, como um registro real). */
const diasAtras = (n: number, horaBrasilia = 12) =>
  new Date(somarDias(HOJE, -n).getTime() + (horaBrasilia + 3) * 3_600_000);

const CLIENTES: ClienteDemo[] = [
  // Clientes antigos: dão uma base de MRR antes da janela de 12 meses do gráfico.
  {
    empresa: "Farma Mais", nome: "Sérgio Antunes", segmento: "Rede de farmácias", status: "ativo", desde: mesesAtras(17, 3),
    projetos: [{ servico: "site", status: "entregue", inicio: mesesAtras(17, 3), entrega: mesesAtras(16, 1), valor: 4200 }],
    mensalidades: [
      { servico: "manutencao", inicio: mesesAtras(16, 1), dia: 1, valor: 350 },
      { servico: "trafego", inicio: mesesAtras(15, 1), dia: 1, valor: 900 },
    ],
  },
  {
    empresa: "Auto Center Ponto Certo", nome: "Jefferson Ramos", segmento: "Auto center", status: "ativo", desde: mesesAtras(14, 9),
    projetos: [{ servico: "site", status: "entregue", inicio: mesesAtras(14, 9), entrega: mesesAtras(13, 20) }],
    mensalidades: [
      { servico: "manutencao", inicio: mesesAtras(13, 20), dia: 20 },
      { servico: "gmn", inicio: mesesAtras(13, 20), dia: 20 },
    ],
  },
  {
    empresa: "Vértice Odontologia", nome: "Dra. Marina Lopes", segmento: "Clínica odontológica", status: "ativo", desde: mesesAtras(11, 4),
    projetos: [{ servico: "site", status: "entregue", inicio: mesesAtras(11, 5), entrega: mesesAtras(11, 28), valor: 2800 }],
    mensalidades: [
      { servico: "manutencao", inicio: mesesAtras(11, 28), dia: diaDaquiA(2) },
      { servico: "gmn", inicio: mesesAtras(9, 1), dia: diaDaquiA(2) },
      { servico: "trafego", inicio: mesesAtras(6, 1), dia: 5 },
    ],
  },
  {
    empresa: "Lumière Estética", nome: "Juliana Prado", segmento: "Estética avançada", status: "ativo", desde: mesesAtras(10, 2),
    mesesDevendo: 1,
    projetos: [{ servico: "site", status: "entregue", inicio: mesesAtras(10, 3), entrega: mesesAtras(10, 25), valor: 3200 }],
    mensalidades: [
      { servico: "manutencao", inicio: mesesAtras(10, 25), dia: diaDaquiA(4) },
      { servico: "gmn", inicio: mesesAtras(8, 1), dia: diaDaquiA(4) },
    ],
  },
  {
    empresa: "Casa Nobre Imóveis", nome: "Ricardo Nobre", segmento: "Imobiliária", status: "ativo", desde: mesesAtras(9, 6),
    observacoes: "Quer integrar os leads do site direto no funil de vendas.",
    projetos: [
      { servico: "site", status: "entregue", inicio: mesesAtras(9, 6), entrega: mesesAtras(8, 2), valor: 3500 },
      { servico: "crm", status: "entregue", inicio: mesesAtras(3, 2), entrega: mesesAtras(3, 20) },
    ],
    mensalidades: [
      { servico: "trafego", inicio: mesesAtras(7, 1), dia: 10, valor: 900 },
      { servico: "crmMensal", inicio: mesesAtras(3, 20), dia: 10 },
    ],
    oportunidades: [
      { titulo: "Implantação de CRM", etapa: "ganho", valor: 1500, mensal: 150, origem: "Cliente da casa", criada: 110, fechada: 86 },
    ],
    atividades: [
      { tipo: "reuniao", descricao: "Treinamento da equipe no CRM.", dias: 70, hora: 14 },
      { tipo: "nota", descricao: "Cliente muito satisfeito. Bom candidato a depoimento para o Instagram.", dias: 30, hora: 9 },
    ],
    tarefas: [
      { titulo: "Pedir depoimento em vídeo", em: 2 },
      { titulo: "Enviar relatório mensal do tráfego", em: -6, concluida: 5 },
    ],
  },
  {
    empresa: "Brasa Burger", nome: "Thiago Brandão", segmento: "Hamburgueria", status: "ativo", desde: mesesAtras(8, 12),
    projetos: [
      { servico: "landing", status: "entregue", inicio: mesesAtras(8, 12), entrega: mesesAtras(8, 22) },
      { servico: "automacao", status: "entregue", inicio: mesesAtras(5, 3), entrega: mesesAtras(5, 24) },
    ],
    mensalidades: [
      { servico: "trafego", inicio: mesesAtras(7, 1), dia: diaDaquiA(6) },
      { servico: "gmn", inicio: mesesAtras(6, 1), dia: diaDaquiA(6) },
    ],
    oportunidades: [
      { titulo: "Delivery próprio (loja online)", etapa: "negociacao", valor: 4500, mensal: 300, origem: "Cliente da casa", criada: 21, naEtapa: 3, previsao: 7,
        observacoes: "Quer sair do iFood. Pediu parcelamento em 3x." },
    ],
    atividades: [
      { tipo: "whatsapp", descricao: "Thiago quer sair das taxas do iFood. Pediu proposta de loja própria.", dias: 20, hora: 21 },
      { tipo: "ligacao", descricao: "Negociando parcelamento em 3x.", dias: 3, hora: 15 },
    ],
    tarefas: [{ titulo: "Ajustar proposta com parcelamento em 3x", em: 3 }],
  },
  {
    empresa: "Studio Equilíbrio Pilates", nome: "Camila Rocha", segmento: "Pilates e fisioterapia", status: "ativo", desde: mesesAtras(7, 8),
    projetos: [{ servico: "site", status: "entregue", inicio: mesesAtras(7, 8), entrega: mesesAtras(6, 3) }],
    mensalidades: [
      { servico: "manutencao", inicio: mesesAtras(6, 3), dia: 15, valor: 250 },
      { servico: "gmn", inicio: mesesAtras(6, 3), dia: 15 },
    ],
  },
  {
    empresa: "Moura & Associados", nome: "Dr. Paulo Moura", segmento: "Advocacia", status: "ativo", desde: mesesAtras(6, 14),
    mesesDevendo: 2,
    projetos: [{ servico: "site", status: "entregue", inicio: mesesAtras(6, 14), entrega: mesesAtras(5, 10), valor: 3000 }],
    mensalidades: [{ servico: "manutencao", inicio: mesesAtras(5, 10), dia: 20 }],
  },
  {
    empresa: "PetVida Veterinária", nome: "Fernanda Alves", segmento: "Clínica veterinária", status: "ativo", desde: mesesAtras(5, 5),
    observacoes: "Pausou o tráfego pago por causa de obra na clínica; quer voltar no próximo trimestre.",
    projetos: [{ servico: "site", status: "entregue", inicio: mesesAtras(5, 5), entrega: mesesAtras(4, 1) }],
    mensalidades: [
      { servico: "gmn", inicio: mesesAtras(4, 1), dia: 8 },
      // Contrato cancelado: mostra a queda (churn) no gráfico de MRR.
      { servico: "trafego", inicio: mesesAtras(4, 1), dia: 8, fim: mesesAtras(2, 8) },
    ],
    oportunidades: [
      { titulo: "Retomar tráfego pago", etapa: "lead", mensal: 600, origem: "Cliente da casa", criada: 9, previsao: 40 },
    ],
    atividades: [{ tipo: "ligacao", descricao: "Obra termina em janeiro. Quer voltar com o tráfego depois.", dias: 9, hora: 11 }],
    tarefas: [{ titulo: "Reoferecer o tráfego pago após a obra", em: 20 }],
  },
  {
    empresa: "Arena Fit Academia", nome: "Lucas Teixeira", segmento: "Academia", status: "ativo", desde: mesesAtras(4, 10),
    projetos: [
      { servico: "landing", status: "entregue", inicio: mesesAtras(4, 10), entrega: mesesAtras(4, 20) },
      { servico: "automacao", status: "em_andamento", inicio: somarDias(HOJE, -9) },
    ],
    mensalidades: [{ servico: "trafego", inicio: mesesAtras(3, 1), dia: diaDaquiA(9), valor: 750 }],
    oportunidades: [
      { titulo: "Automação de WhatsApp", etapa: "ganho", valor: 1800, origem: "Google", criada: 25, fechada: 10 },
    ],
  },
  {
    empresa: "Doce Ateliê", nome: "Beatriz Campos", segmento: "Confeitaria artesanal", status: "ativo", desde: mesesAtras(3, 3),
    projetos: [{ servico: "loja", status: "entregue", inicio: mesesAtras(3, 3), entrega: mesesAtras(2, 12) }],
    mensalidades: [
      { servico: "manutencao", inicio: mesesAtras(2, 12), dia: 12 },
      { servico: "gmn", inicio: mesesAtras(1, 1), dia: 12 },
    ],
    oportunidades: [
      { titulo: "Loja online + manutenção", etapa: "ganho", valor: 4500, mensal: 300, origem: "Instagram", criada: 108, fechada: 85 },
    ],
  },
  {
    empresa: "Ótica Visão Clara", nome: "Roberto Kim", segmento: "Ótica", status: "ativo", desde: mesesAtras(2, 7),
    projetos: [{ servico: "site", status: "entregue", inicio: mesesAtras(2, 7), entrega: mesesAtras(1, 5) }],
    mensalidades: [{ servico: "gmn", inicio: mesesAtras(1, 5), dia: 25 }],
    oportunidades: [
      { titulo: "Site + Google Meu Negócio", etapa: "ganho", valor: 2500, mensal: 180, origem: "Google", criada: 70, fechada: 55 },
    ],
  },
  {
    empresa: "Rota Sul Transportes", nome: "Anderson Vieira", segmento: "Logística", status: "ativo", desde: mesesAtras(1, 18),
    projetos: [
      { servico: "site", status: "em_andamento", inicio: somarDias(HOJE, -21), valor: 3800 },
      { servico: "crm", status: "em_andamento", inicio: somarDias(HOJE, -4) },
    ],
    oportunidades: [
      { titulo: "Site + CRM", etapa: "ganho", valor: 5300, origem: "Indicação", criada: 35, fechada: 14 },
    ],
  },
  {
    empresa: "Bistrô Oliva", nome: "Giovanna Ferri", segmento: "Restaurante", status: "ativo", desde: inicioDoMes(HOJE),
    projetos: [{ servico: "landing", status: "entregue", inicio: inicioDoMes(HOJE), entrega: HOJE }],
    mensalidades: [{ servico: "trafego", inicio: inicioDoMes(HOJE), dia: diaDaquiA(14) }],
    oportunidades: [
      { titulo: "Landing page + tráfego", etapa: "ganho", valor: 1200, mensal: 600, origem: "Instagram", criada: 15, fechada: 0 },
    ],
    atividades: [{ tipo: "whatsapp", descricao: "Giovanna aprovou a landing page. Campanha no ar.", dias: 0, hora: 10 }],
    tarefas: [{ titulo: "Conferir resultados da 1ª semana de campanha", em: 7 }],
  },
  {
    empresa: "Nexa Engenharia", nome: "Eduardo Nexa", segmento: "Engenharia civil", status: "prospect",
    observacoes: "Reunião feita. Proposta de site + CRM enviada, aguardando retorno.",
    oportunidades: [
      { titulo: "Site + CRM", etapa: "proposta", valor: 4200, mensal: 150, origem: "Indicação", criada: 20, naEtapa: 6, previsao: 10 },
    ],
    atividades: [
      { tipo: "reuniao", descricao: "Reunião no escritório. Querem site novo e organizar os leads de obras num CRM.", dias: 19, hora: 10 },
      { tipo: "email", descricao: "Proposta enviada: site institucional + implantação de CRM.", dias: 6, hora: 17 },
      { tipo: "whatsapp", descricao: "Eduardo confirmou que recebeu. Vai avaliar com o sócio essa semana.", dias: 3, hora: 9 },
    ],
    tarefas: [{ titulo: "Ligar para saber da proposta", em: 0 }],
  },
  {
    empresa: "Bella Moda Boutique", nome: "Patrícia Souza", segmento: "Moda feminina", status: "prospect",
    observacoes: "Vende só pelo Instagram. Interesse em loja online com Pix.",
    oportunidades: [
      { titulo: "Loja online com Pix", etapa: "contato", valor: 4500, mensal: 300, origem: "Instagram", criada: 8, naEtapa: 3, previsao: 25 },
    ],
    atividades: [{ tipo: "whatsapp", descricao: "Patrícia respondeu o story. Vende roupas só por DM hoje.", dias: 3, hora: 20 }],
    tarefas: [{ titulo: "Mandar exemplos de lojas de moda", em: 5 }],
  },
  {
    empresa: "Construtora Alicerce", nome: "Marcos Pereira", segmento: "Construção civil", status: "pausado", desde: mesesAtras(2, 20),
    projetos: [{ servico: "site", status: "pausado", inicio: mesesAtras(2, 20), valor: 2900 }],
    observacoes: "Projeto pausado aguardando fotos das obras.",
  },
  {
    empresa: "Café Grão Nobre", nome: "Henrique Duarte", segmento: "Cafeteria", status: "encerrado", desde: mesesAtras(11, 15),
    mensalidades: [{ servico: "manutencao", inicio: mesesAtras(11, 15), dia: 15, fim: mesesAtras(5, 15) }],
  },
  // ---------- Só no funil (ainda não compraram) ----------
  {
    empresa: "Clínica Renova", nome: "Dra. Aline Castro", segmento: "Dermatologia", status: "prospect",
    oportunidades: [{ titulo: "Site + Google Meu Negócio", etapa: "lead", valor: 2500, mensal: 180, origem: "Instagram", criada: 1 }],
    tarefas: [{ titulo: "Responder a mensagem no Instagram", em: 0 }],
  },
  {
    empresa: "Barbearia Navalha", nome: "Diego Martins", segmento: "Barbearia", status: "prospect",
    oportunidades: [{ titulo: "Landing page de agendamento", etapa: "lead", valor: 1200, origem: "Instagram", criada: 16 }],
  },
  {
    empresa: "Studio Ink Tattoo", nome: "Rafa Lima", segmento: "Estúdio de tatuagem", status: "prospect",
    oportunidades: [{ titulo: "Google Meu Negócio + tráfego", etapa: "contato", mensal: 780, origem: "Instagram", criada: 11, naEtapa: 5 }],
  },
  {
    empresa: "Hotel Mirante da Serra", nome: "Cláudia Ramos", segmento: "Hotelaria", status: "prospect",
    observacoes: "Pediu proposta com sistema de reservas. Não respondeu o último e-mail.",
    oportunidades: [{ titulo: "Site com reservas online", etapa: "proposta", valor: 5200, mensal: 300, origem: "Site", criada: 30, naEtapa: 19, previsao: -3 }],
    atividades: [
      { tipo: "ligacao", descricao: "Cláudia pediu site com reservas e fotos dos chalés.", dias: 28, hora: 15 },
      { tipo: "email", descricao: "Proposta enviada com sistema de reservas.", dias: 19, hora: 11 },
      { tipo: "email", descricao: "Follow-up da proposta. Sem resposta.", dias: 9, hora: 10 },
    ],
    tarefas: [{ titulo: "Cobrar retorno da proposta (ligar)", em: -2 }],
  },
  {
    empresa: "Escola Pequeno Saber", nome: "Márcia Nunes", segmento: "Educação infantil", status: "prospect",
    oportunidades: [{ titulo: "Site + tráfego para matrículas", etapa: "negociacao", valor: 3000, mensal: 600, origem: "Google", criada: 26, naEtapa: 4, previsao: 5 }],
    atividades: [
      { tipo: "ligacao", descricao: "Márcia viu o anúncio no Google. Matrículas de 2027 começam em janeiro.", dias: 25, hora: 14 },
      { tipo: "reuniao", descricao: "Apresentei cases de escolas. Pediu desconto no setup.", dias: 4, hora: 16 },
    ],
    tarefas: [{ titulo: "Enviar contrato com 10% de desconto no setup", em: 0 }],
  },
  {
    empresa: "Imobiliária Horizonte", nome: "Paulo Henrique", segmento: "Imobiliária", status: "prospect",
    oportunidades: [{ titulo: "CRM + automação de WhatsApp", etapa: "negociacao", valor: 3300, mensal: 150, origem: "LinkedIn", criada: 18, naEtapa: 2, previsao: 12 }],
    atividades: [
      { tipo: "whatsapp", descricao: "Paulo chamou pelo LinkedIn. Perdem leads porque ninguém responde rápido no WhatsApp.", dias: 17, hora: 18 },
      { tipo: "reuniao", descricao: "Demonstração do CRM por vídeo. Gostou do funil e da automação.", dias: 2, hora: 10 },
    ],
    tarefas: [{ titulo: "Reunião final com a diretoria", em: 1 }],
  },
  {
    empresa: "Mercado Bom Preço", nome: "Sandro Oliveira", segmento: "Supermercado", status: "prospect",
    oportunidades: [{ titulo: "Loja online", etapa: "perdido", valor: 4500, origem: "Google", criada: 40, fechada: 12, motivo: "Preço" }],
  },
  {
    empresa: "Auto Escola Direção", nome: "Vera Lúcia", segmento: "Autoescola", status: "prospect",
    oportunidades: [{ titulo: "Site + tráfego", etapa: "perdido", valor: 2500, mensal: 600, origem: "Indicação", criada: 45, fechada: 20, motivo: "Parou de responder" }],
  },
  {
    empresa: "Pizzaria Forno a Lenha", nome: "Giuseppe Rossi", segmento: "Pizzaria", status: "prospect",
    oportunidades: [{ titulo: "Landing page de delivery", etapa: "perdido", valor: 1200, origem: "Instagram", criada: 70, fechada: 50, motivo: "Sem orçamento agora" }],
  },
];

async function main() {
  // Banco com dados só é apagado no modo demo. O banco real nunca.
  const [clientes, servicos] = await Promise.all([db.cliente.count(), db.servico.count()]);
  if (clientes + servicos > 0 && process.env.PAINEL_DEMO !== "1") {
    console.error(
      `\n✖ Este banco já tem ${clientes} cliente(s) e ${servicos} serviço(s), e o seed APAGARIA tudo.\n` +
        `  Não fiz nada. Para os dados de demonstração, use:  npm run demo\n`,
    );
    process.exit(1);
  }

  // Ordem importa por causa das chaves estrangeiras (filhos antes dos pais).
  await db.pagamento.deleteMany();
  await db.atividade.deleteMany();
  await db.tarefa.deleteMany();
  await db.oportunidade.deleteMany();
  await db.mensalidade.deleteMany();
  await db.projeto.deleteMany();
  await db.servico.deleteMany();
  await db.cliente.deleteMany();

  const idDoServico = {} as Record<ChaveServico, string>;
  for (const [chave, s] of Object.entries(SERVICOS) as [ChaveServico, (typeof SERVICOS)[ChaveServico]][]) {
    const criado = await db.servico.create({
      data: { nome: s.nome, tipo: s.tipo, precoPadrao: reais(s.preco), descricao: s.descricao },
    });
    idDoServico[chave] = criado.id;
  }

  for (const [i, c] of CLIENTES.entries()) {
    const slug = c.empresa.normalize("NFD").replace(/[^\w ]/g, "").toLowerCase().split(" ")[0];
    const cliente = await db.cliente.create({
      data: {
        nome: c.nome,
        empresa: c.empresa,
        segmento: c.segmento,
        status: c.status,
        clienteDesde: c.desde,
        observacoes: c.observacoes,
        // Contatos claramente fictícios (domínio .example é reservado para exemplos).
        whatsapp: `(48) 90000-${String(i + 1).padStart(4, "0")}`,
        email: `contato@${slug}.example`,
      },
    });

    for (const p of c.projetos ?? []) {
      const servico = SERVICOS[p.servico];
      await db.projeto.create({
        data: {
          titulo: `${servico.nome} — ${c.empresa}`,
          clienteId: cliente.id,
          servicoId: idDoServico[p.servico],
          status: p.status,
          dataInicio: p.inicio,
          dataEntrega: p.entrega,
          valor: reais(p.valor ?? servico.preco),
        },
      });
    }

    for (const m of c.mensalidades ?? []) {
      const servico = SERVICOS[m.servico];
      const mensalidade = await db.mensalidade.create({
        data: {
          clienteId: cliente.id,
          servicoId: idDoServico[m.servico],
          descricao: servico.nome,
          valorMensal: reais(m.valor ?? servico.preco),
          diaVencimento: m.dia,
          inicio: m.inicio,
          fim: m.fim,
          status: m.fim ? "cancelada" : "ativa",
        },
      });

      // Pagamentos: todo mês já vencido foi pago (1 a 3 dias depois), menos os
      // últimos `mesesDevendo`. Alguns pagam o mês atual adiantado.
      const vencidos: { competencia: Date; vencimento: Date }[] = [];
      for (let mes = maiorData(inicioDoMes(m.inicio), CONTROLE); mes <= inicioDoMes(HOJE); mes = somarMeses(mes, 1)) {
        const vencimento = vencimentoNoMes(m.dia, mes);
        if (vencimento < m.inicio || (m.fim && vencimento > m.fim)) continue;
        if (vencimento < HOJE) vencidos.push({ competencia: mes, vencimento });
        else if (i % 3 === 0) {
          await db.pagamento.create({
            data: { mensalidadeId: mensalidade.id, competencia: mes, valor: mensalidade.valorMensal, pagoEm: diasAtras(0, 9) },
          });
        }
      }
      for (const v of vencidos.slice(0, vencidos.length - (c.mesesDevendo ?? 0))) {
        await db.pagamento.create({
          data: {
            mensalidadeId: mensalidade.id,
            competencia: v.competencia,
            valor: mensalidade.valorMensal,
            pagoEm: new Date(v.vencimento.getTime() + ((i % 3) + 1) * 86_400_000 + 15 * 3_600_000),
          },
        });
      }
    }

    for (const o of c.oportunidades ?? []) {
      await db.oportunidade.create({
        data: {
          clienteId: cliente.id,
          titulo: o.titulo,
          etapa: o.etapa,
          valor: reais(o.valor ?? 0),
          valorMensal: reais(o.mensal ?? 0),
          origem: o.origem,
          observacoes: o.observacoes,
          motivoPerda: o.motivo,
          previsaoFechamento: o.previsao === undefined ? null : somarDias(HOJE, o.previsao),
          criadoEm: diasAtras(o.criada),
          etapaDesde: diasAtras(o.fechada ?? o.naEtapa ?? o.criada),
          fechadaEm: o.fechada === undefined ? null : diasAtras(o.fechada),
        },
      });
    }

    // Linha do tempo: o que o CRM teria anotado sozinho em cada oportunidade...
    for (const o of c.oportunidades ?? []) {
      const eventos = [{ dias: o.criada, descricao: `Nova oportunidade no funil: “${o.titulo}”` }];
      if (o.naEtapa !== undefined && o.naEtapa !== o.criada && o.fechada === undefined) {
        eventos.push({ dias: o.naEtapa, descricao: `“${o.titulo}” movida para ${ROTULO_ETAPA[o.etapa]}` });
      }
      if (o.fechada !== undefined) {
        eventos.push({
          dias: o.fechada,
          descricao:
            o.etapa === "ganho"
              ? `Oportunidade ganha: “${o.titulo}” 🎉`
              : `Oportunidade perdida: “${o.titulo}”${o.motivo ? ` — motivo: ${o.motivo}` : ""}`,
        });
      }
      for (const e of eventos) {
        await db.atividade.create({
          data: { clienteId: cliente.id, tipo: "sistema", descricao: e.descricao, data: diasAtras(e.dias, 8), criadoEm: diasAtras(e.dias, 8) },
        });
      }
    }
    // ...e o que a pessoa registrou.
    for (const a of c.atividades ?? []) {
      await db.atividade.create({
        data: { clienteId: cliente.id, tipo: a.tipo, descricao: a.descricao, data: diasAtras(a.dias, a.hora), criadoEm: diasAtras(a.dias, a.hora) },
      });
    }
    for (const t of c.tarefas ?? []) {
      await db.tarefa.create({
        data: {
          clienteId: cliente.id,
          titulo: t.titulo,
          vencimento: somarDias(HOJE, t.em),
          concluida: t.concluida !== undefined,
          concluidaEm: t.concluida === undefined ? null : diasAtras(t.concluida, 17),
        },
      });
    }
  }

  // Tarefas da própria GCF (sem cliente).
  await db.tarefa.createMany({
    data: [
      { titulo: "Renovar o domínio gcftech.com.br", vencimento: somarDias(HOJE, 10) },
      { titulo: "Postar case da Casa Nobre no Instagram", vencimento: somarDias(HOJE, -1), concluida: true, concluidaEm: diasAtras(1, 18) },
    ],
  });

  const totais = await Promise.all([db.cliente.count(), db.servico.count(), db.projeto.count(), db.mensalidade.count(), db.oportunidade.count(), db.atividade.count(), db.tarefa.count(), db.pagamento.count()]);
  console.log(`✔ Demo pronta: ${totais[0]} clientes, ${totais[1]} serviços, ${totais[2]} projetos, ${totais[3]} mensalidades, ${totais[4]} oportunidades, ${totais[5]} atividades, ${totais[6]} tarefas, ${totais[7]} pagamentos.`);
}

main()
  .catch((erro) => {
    console.error(erro);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
