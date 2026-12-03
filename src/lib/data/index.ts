/**
 * Camada de serviços de dados — a ÚNICA porta de entrada para o banco.
 *
 * Quem usa:
 *  - páginas do painel (Server Components) e Server Actions;
 *  - rotas REST em src/app/api/**;
 *  - (futuro) o assistente de IA, via src/lib/assistant/ferramentas.ts.
 *
 * Regra de ouro: regra de negócio (o que conta como MRR, quando um cliente
 * pode ser excluído...) mora AQUI, nunca na tela nem na rota.
 */
export * from "./clientes";
export * from "./servicos";
export * from "./projetos";
export * from "./mensalidades";
export * from "./metricas";
export * from "./vendas";
export * from "./oportunidades";
export * from "./atividades";
export * from "./tarefas";
export * from "./anotacoes";
export * from "./erros";
