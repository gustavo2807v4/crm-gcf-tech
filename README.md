# CRM GCF Tech

**CRM sob medida para agências: clientes, funil de vendas, mensalidades e um assistente de IA que responde perguntas sobre o negócio consultando os dados em tempo real.**

Construído para uso real na [GCF Tech](https://gcftech.cloud), minha agência de sites, sistemas e automação.

![Next.js](https://img.shields.io/badge/Next.js_16-000000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React_19-20232A?logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_4-0B1120?logo=tailwindcss&logoColor=38BDF8)
![Prisma](https://img.shields.io/badge/Prisma_7-2D3748?logo=prisma&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-003B57?logo=sqlite&logoColor=white)
![Gemini](https://img.shields.io/badge/Gemini_(tool_use)-1A73E8?logo=googlegemini&logoColor=white)

![Visão geral do CRM](docs/prints/01-visao-geral.jpg)

> As imagens são do **modo demonstração**, com empresas fictícias.

## O problema

Clientes, propostas e mensalidades viviam espalhados em planilhas e no WhatsApp. Faltava responder o básico: *quanto entra todo mês? Quem está atrasado? Qual negócio está esfriando?* Os CRMs prontos ou são caros, ou não entendem o modelo de uma agência (projeto pontual + mensalidade recorrente).

## Funcionalidades

| | |
|---|---|
| ![Assistente IA](docs/prints/03-assistente-ia.jpg) | **🤖 Assistente de IA.** Perguntas em português ("quem está atrasado?", "o que está parado no funil?"). O modelo escolhe entre 16 consultas do CRM, o código executa e a IA resume com uma recomendação. Só leitura: não altera nada. |
| ![Funil de vendas](docs/prints/02-funil-de-vendas.jpg) | **🎯 Funil de vendas (estilo Pipedrive).** Kanban com arrastar e soltar, previsão ponderada pela chance de cada etapa, taxa de conversão, ciclo de venda e alerta de negócio parado. "Ganho" abre o registro da venda. |
| ![Mensalidades](docs/prints/04-mensalidades-churn-ltv.jpg) | **💰 Receita recorrente (estilo Baremetrics).** MRR, ARR, ticket médio, pagamentos por mês, atrasos acumulados, MRR novo × cancelado, churn, LTV e vida média do cliente. |
| ![Linha do tempo](docs/prints/05-cliente-linha-do-tempo.jpg) | **🤝 Relacionamento (estilo HubSpot).** Linha do tempo de cada cliente com ligações, WhatsApp, reuniões e eventos automáticos, mais tarefas de follow-up: nenhum negócio fica sem próximo passo. |
| ![Busca rápida](docs/prints/06-busca-rapida.jpg) | **⌨️ Busca rápida (Ctrl+K).** Clientes, negócios e páginas, ou a pergunta vai direto para o assistente. |
| ![Login](docs/prints/07-login.jpg) | **🔐 Login próprio.** Senha com hash scrypt, sessão em cookie assinado (HMAC) e checagem em duas camadas. |

## Decisões técnicas que valem a leitura

- **A IA não faz conta.** No primeiro teste com o modelo real, ele converteu centavos com uma casa a mais (R$ 80.480 em vez de R$ 8.040) e depois confundiu MRR com ARR. Solução: o código calcula tudo e entrega à IA os valores **já formatados**, com nomes que não deixam dúvida (`mrr_hoje_receita_mensal`). A IA só interpreta. → [`src/lib/assistant/`](src/lib/assistant)
- **Tool use sem SDK.** O ciclo pergunta → ferramenta → resultado → resposta é HTTP puro, com repetição automática em sobrecarga (503), modelo reserva quando a cota acaba e o schema Zod traduzido para o formato do Gemini. → [`agente.ts`](src/lib/assistant/agente.ts), [`gemini.ts`](src/lib/assistant/gemini.ts)
- **Uma porta só para o banco.** Telas, Server Actions, API REST e IA usam as mesmas funções de [`src/lib/data`](src/lib/data). A regra de negócio mora num lugar só.
- **Histórico que não mente.** Eventos automáticos (venda registrada, negócio movido) são gravados **na mesma transação** da mudança e não podem ser forjados nem apagados.
- **Dinheiro em centavos, datas sem fuso.** Valores são inteiros e só viram "R$" na tela; datas de calendário ficam em UTC para "05/10" nunca virar "04/10".
- **MRR calculado, não armazenado.** Um contrato conta numa data se `inicio ≤ data ≤ fim`, o que permite reconstruir qualquer mês do passado sem tabelas de "foto".
- **Cobrança por competência.** Atrasos olham todos os meses devidos, não só o atual, e "registrar pagamento" quita sempre o mês mais antigo em aberto.
- **Segurança em duas camadas.** `proxy.ts` barra quem não está logado e cada Server Action confere a sessão de novo, já que actions são endpoints públicos.

## Rodando o demo

Requer Node.js 20 ou mais recente.

```bash
git clone https://github.com/gustavo2807v4/crm-gcf-tech.git
cd crm-gcf-tech
npm install
cp .env.example .env       # no Windows: copy .env.example .env
npx prisma generate
npm run criar-acesso       # escolha e-mail e senha de acesso
npm run demo               # http://localhost:3001, com empresas fictícias
```

Para o assistente de IA, crie uma chave grátis em [aistudio.google.com/apikey](https://aistudio.google.com/apikey) e coloque `GEMINI_API_KEY="..."` no `.env`.

## Sobre

Desenvolvido por **Gustavo Farias** ([LinkedIn](https://www.linkedin.com/in/gustavo-fariasdev/)), fundador da GCF Tech, com o apoio do [Claude Code](https://claude.com/claude-code).

---

# Documentação técnica

## Online (Vercel + Turso)

O CRM real roda em **Vercel** (o site) + **Turso** (SQLite na nuvem), para usar pelo celular.

- O código escolhe o banco pelo endereço: `libsql://...` → Turso; `file:...` → arquivo local (dev e demo).
- **Atualizar o site:** `git push` na `main` (a Vercel publica sozinha).
- **Migração nova:** crie no PC (`npx prisma migrate dev`), depois `npm run turso -- migrar` **antes** do push.
- **Configurações:** `npm run vercel-env` copia do `.env` para a Vercel (como Sensitive). Depois, um novo deploy.
- **Backup:** com `TURSO_DATABASE_URL` e `TURSO_AUTH_TOKEN` no `.env`, `npm run backup` (e a tarefa diária) baixa o banco online para um arquivo SQLite comum.
- **Login:** 5 senhas erradas do mesmo IP (ou 30 no total) bloqueiam por 15 minutos.
- `npm run turso -- status` mostra quantos registros há em cada tabela online.

## Uso no dia a dia (Windows)

Alternativa sem internet (hoje desativada, porque o CRM está online): o CRM roda em **modo de produção** (compilado, leve na memória) e sobe sozinho:

```powershell
npm run build              # uma vez, para compilar
npm run inicio-automatico  # cria as tarefas do Windows e o atalho na área de trabalho
```

- **Tarefa "CRM GCF Tech":** ao entrar no Windows, sobe o painel em `http://localhost:3000`, sem janela. Escuta só em `127.0.0.1`: nenhuma outra máquina da rede (nem VPN) alcança o painel.
- **Tarefa "CRM GCF Tech - backup":** backup diário às 12:30 em `BACKUP_DIR` (ex.: uma pasta do OneDrive). Se o PC estava desligado no horário, roda assim que ligar.
- **Atalho "CRM GCF Tech"** na área de trabalho.
- **Depois de mudar o código:** `npm run atualizar` faz backup, aplica migrações, recompila e reinicia.
- **Logs:** `logs/crm.log` e `logs/backup.log`.
- **Desinstalar:** `npm run inicio-automatico -- -Remover`.

## Rodando (desenvolvimento)

```bash
npm install
npx prisma migrate dev     # cria prisma/dev.db e gera o cliente
npm run criar-acesso       # define e-mail, nome e senha de acesso
npm run dev                # http://localhost:3000
```

### Login

- `npm run criar-acesso` pergunta e-mail, nome e senha (a senha fica escondida)
  e grava no `.env` **só o hash** da senha (scrypt), nunca a senha. Rodar de
  novo troca a senha e desloga todos os navegadores.
- A sessão é um cookie `httpOnly` assinado (HMAC) que vale 7 dias.
- Duas camadas: `src/proxy.ts` manda para `/login` quem não está logado, e
  **toda Server Action** confere a sessão de novo (`src/lib/acoes.ts`).
- A API (`/api/*`) continua protegida pela `x-api-key`.

### Modo demonstração (para prints e apresentações)

```bash
npm run demo               # http://localhost:3001 — empresas fictícias
```

Recria `prisma/demo.db` com 18 empresas fictícias e um ano de histórico, e sobe
o painel na porta 3001 com o selo **DEMO**. Seu banco real (`prisma/dev.db`) não
é tocado, e os dois podem rodar ao mesmo tempo.

### Seus dados

Tudo fica num arquivo só: `prisma/dev.db` (fora do Git, de propósito).

- `npm run backup` salva uma cópia em `backups/` (guarda as 30 mais recentes).
  Para guardar fora do computador, aponte `BACKUP_DIR` no `.env` para uma pasta
  do Google Drive/OneDrive.
- **Restaurar:** pare o `npm run dev`, copie o backup escolhido por cima de
  `prisma/dev.db` e suba o painel de novo.
- O seed (`prisma/seed.ts`) só apaga dados no modo demo. Num banco com
  clientes ou serviços, `npx prisma db seed` se recusa a rodar.

Outros comandos úteis:

| Comando | Para quê |
|---|---|
| `npx prisma studio` | Ver/editar o banco numa interface web |
| `npx prisma migrate dev --name <nome>` | Depois de mudar o `schema.prisma`. **Reinicie o `npm run dev` em seguida**: a conexão do Prisma fica guardada na memória e não enxerga tabelas novas (dá erro `Cannot read properties of undefined (reading 'findMany')`) |
| `npx prisma generate` | Regenerar o cliente (`src/generated/prisma`) |
| `npm run build` | Build de produção (o teste mais rigoroso) |

> O npm 11 bloqueia scripts de instalação por padrão. Os pacotes que precisam
> deles (better-sqlite3, prisma, esbuild) já estão liberados em `allowScripts`
> no `package.json`.

## Arquitetura

```
           Telas (Server Components)      Rotas /api/*        Assistente IA (Gemini)
           + Server Actions (actions.ts)  (x-api-key)         /api/assistant
                     │                        │                     │
                     │                        │       src/lib/assistant/ferramentas.ts
                     └────────────┬───────────┴─────────────────────┘
                                  ▼
                   src/lib/data/*   ← regra de negócio (ÚNICA porta p/ o banco)
                                  ▼
                   src/lib/db.ts → Prisma → SQLite (prisma/dev.db)
```

| Pasta | O que tem |
|---|---|
| `prisma/schema.prisma` | Modelo de dados (comentado) |
| `prisma/seed.ts` | Dados de demonstração (fictícios), com datas relativas a hoje |
| `src/proxy.ts`, `src/lib/auth/` | Login: hash da senha, token da sessão, checagens |
| `src/app/login/` | Tela de login e ações de entrar/sair |
| `scripts/` | `criar-acesso`, `demo`, `backup` |
| `src/lib/data/` | Consultas e regras: `listarClientes`, `calcularMRR`, `proximosVencimentos`… |
| `src/lib/validations/` | Schemas Zod de entrada (formulários + API) e de consulta (filtros) |
| `src/lib/assistant/` | Catálogo de ferramentas para a IA |
| `src/app/(painel)/` | As telas. Cada pasta tem `page.tsx`, `loading.tsx` e `actions.ts` |
| `src/app/api/` | API REST |
| `src/components/` | Componentes; `ui/` é do shadcn |

### Decisões importantes

- **Dinheiro em centavos (`Int`).** Só vira "R$" na tela (`src/lib/dinheiro.ts`).
- **Datas de calendário em UTC.** Ficam gravadas como meia-noite UTC, o que evita que "05/10" vire "04/10" por causa do fuso (`src/lib/datas.ts`).
- **O histórico do MRR é calculado**, não armazenado. Um contrato conta numa data se `inicio ≤ data` e (`fim` vazio ou `fim ≥ data`). Por isso, ao cancelar uma mensalidade o sistema grava `fim = hoje`. A regra está em `contratoVigenteEm` (`src/lib/data/metricas.ts`).
- **O faturamento do mês é o PREVISTO**: mensalidades que vencem no mês mais projetos entregues no mês. O que **entrou de fato** está em "Recebido no mês".
- **Pagamentos.** Cada mensalidade tem um pagamento por mês (a "competência"). Está **atrasada** se algum mês já venceu sem pagamento; "Registrar pagamento" quita sempre o **mês mais antigo** em aberto, e "Desfazer" apaga o último. O controle começa em `PAGAMENTOS_DESDE` (`.env`, padrão `2026-12`): meses anteriores contam como acertados, para clientes antigos não virarem "devedores" de meses que nunca foram registrados. O demo usa 3 meses atrás.
- **Saúde da receita (estilo Baremetrics).** Por mês: MRR **novo** (contratos que começaram) e **cancelado** (que terminaram). **Churn** = cancelado ÷ MRR do início do mês; **LTV** = ticket médio ÷ churn médio dos últimos 3 meses. Reajustes de valor não entram, porque o sistema guarda só o valor atual.
- **Exclusão protegida.** Cliente com projetos ou mensalidades não pode ser excluído; marque-o como *Encerrado*. Serviço usado em projeto também não.
- **Funil de vendas (estilo Pipedrive).** Cada oportunidade tem valor único e valor mensal *estimados*. A etapa define a chance de fechar (Lead 10%, Contato 25%, Proposta 50%, Negociação 75%), usada na **previsão ponderada**. Negócio há 14 dias ou mais na mesma etapa aparece como *parado*. **Ganho** abre o "Registrar venda", que é onde nascem os projetos e as mensalidades de verdade. **Perdido** pede o motivo, que alimenta as métricas. Regras em `src/lib/data/oportunidades.ts`; chances e textos em `src/lib/rotulos.ts`.
- **Relacionamento (estilo HubSpot).** A linha do tempo do cliente junta o que você registra (ligação, WhatsApp, reunião, e-mail, nota) e o que o CRM anota sozinho (oportunidade criada ou movida, venda registrada). As anotações automáticas são gravadas **na mesma transação** da mudança, então nunca há venda sem registro nem registro sem venda. Ao registrar um contato dá para já agendar o **próximo passo** (vira tarefa). No funil, todo negócio aberto mostra o próximo passo, ou avisa "Sem próximo passo".
- **Filtros na URL** (`?status=ativo`). A página filtra direto no banco, e o link pode ser salvo ou compartilhado.
- **Cache Components (Next 16).** Os dados são lidos em cada requisição. Toda consulta passa por `io()` (`src/lib/db.ts`) e o relógio é lido via `hojeDaRequisicao()`. Assim o build não "congela" dados nem datas.

## API

Todas as rotas exigem o header `x-api-key` igual ao `API_KEY` do `.env`.
Respostas: `{ "dados": ... }` ou `{ "erro": "...", "campos"?: {...} }`.
Valores monetários vão e voltam **em centavos**.

| Método | Rota | |
|---|---|---|
| GET / POST | `/api/clientes` | filtros `?busca=&status=` |
| GET / PUT / DELETE | `/api/clientes/:id` | GET traz projetos e mensalidades |
| GET / POST | `/api/servicos` | `?tipo=pontual\|mensal` |
| GET / PUT / DELETE | `/api/servicos/:id` | |
| GET / POST | `/api/projetos` | `?status=&clienteId=&busca=` |
| GET / PUT / PATCH / DELETE | `/api/projetos/:id` | PATCH `{status}` |
| GET / POST | `/api/mensalidades` | `?status=&clienteId=` |
| GET / PUT / PATCH / DELETE | `/api/mensalidades/:id` | PATCH `{status}` |
| POST / DELETE | `/api/mensalidades/:id/pagamento` | POST quita o mês mais antigo em aberto; DELETE desfaz o último |
| GET | `/api/metricas/cobrancas` | recebido no mês, em atraso (e quem), a vencer |
| GET | `/api/metricas/saude` | MRR novo × cancelado por mês, churn, LTV, vida média |
| GET / POST | `/api/oportunidades` | `?etapa=&clienteId=&busca=&apenasRecentes=true`; POST aceita `novoClienteNome` (cria o prospect) |
| GET / PUT / PATCH / DELETE | `/api/oportunidades/:id` | PATCH `{etapa, motivoPerda?}` |
| GET | `/api/metricas/funil` | pipeline, previsão, conversão, motivos de perda |
| GET / POST | `/api/atividades` | `?clienteId=&limite=50`; POST `{clienteId, tipo, descricao, data?, proximoPasso?, proximoPassoData?}` |
| DELETE | `/api/atividades/:id` | registros automáticos (`sistema`) não se apagam |
| GET / POST | `/api/tarefas` | `?clienteId=&situacao=pendentes\|concluidas\|todas` |
| PUT / PATCH / DELETE | `/api/tarefas/:id` | PATCH `{concluida}` |
| GET | `/api/metricas/resumo` | tudo da Visão Geral |
| GET | `/api/metricas/mrr` | `?data=AAAA-MM-DD` |
| GET | `/api/metricas/historico-mrr` | `?meses=12` |
| GET | `/api/metricas/faturamento` | `?mes=AAAA-MM` |
| GET | `/api/metricas/vencimentos` | `?dias=30` |
| GET / POST | `/api/ferramentas` | catálogo / executar `{nome, args}`. **Exceção:** devolve dinheiro já em reais (`"R$ 8.040,00"`), como a IA recebe |
| POST | `/api/assistant` | `{pergunta}` ou `{mensagens}` → `{texto, ferramentas}` |

```bash
curl -H "x-api-key: troque-esta-chave" "http://localhost:3000/api/metricas/vencimentos?dias=7"
```

## Assistente IA e busca rápida

- **Ligar o assistente:** crie uma chave grátis (sem cartão) em [aistudio.google.com/apikey](https://aistudio.google.com/apikey), coloque `GEMINI_API_KEY="..."` no `.env` e reinicie o `npm run dev`. Sem a chave, a tela /assistente mostra esse passo a passo.
- **Como funciona (tool use):** `src/lib/assistant/agente.ts` manda a conversa e a lista de ferramentas ao Gemini. Quando ele pede uma ferramenta, o CRM executa a função de `src/lib/data` e devolve o resultado, até o modelo responder (no máximo 6 voltas). O modelo **nunca acessa o banco** e só tem ferramentas de **consulta**.
- **Provedor:** `src/lib/assistant/gemini.ts` (HTTP puro, sem SDK). O modelo padrão é o apelido `gemini-flash-latest`; troque com `GEMINI_MODEL`. Para outro provedor (Claude, OpenAI), basta escrever um arquivo equivalente.
- **Plano grátis:** limites baixos e que mudam (o erro 429 vira uma mensagem clara), e o Google pode usar os dados enviados para melhorar os produtos dele. Para apresentações, use o modo demo.
- **Nova pergunta que a IA ainda não sabe responder?** Crie a função em `src/lib/data` e registre em `ferramentas.ts`: a API, a tela e a IA passam a usar a mesma função.
- **Ctrl+K** (ou "Buscar…" na sidebar): busca clientes, negócios e páginas, ou manda a pergunta direto para o assistente.

## Migrar para Postgres / Supabase

1. `schema.prisma`: `provider = "postgresql"`
2. `src/lib/db.ts` (e `prisma/seed.ts`): troque `PrismaBetterSqlite3` por `PrismaPg` (`@prisma/adapter-pg`)
3. `.env`: `DATABASE_URL` com a connection string
4. Apague `prisma/migrations` e rode `npx prisma migrate dev --name inicial`

## Antes de publicar na internet

O painel já tem login. Antes de qualquer deploy:

- troque o `API_KEY` por um valor aleatório;
- use HTTPS (o cookie de sessão vira `secure` automaticamente em produção);
- troque o SQLite por Postgres se a hospedagem não tiver disco persistente
  (Vercel, por exemplo).
