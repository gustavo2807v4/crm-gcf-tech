import {
  ArrowLeftIcon,
  HandCoinsIcon,
  MailIcon,
  PencilIcon,
  PhoneIcon,
  PlusIcon,
  Trash2Icon,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { FormCliente } from "@/components/clientes/form-cliente";
import { ConfirmarExclusao } from "@/components/confirmar-exclusao";
import { EstadoVazio } from "@/components/estado-vazio";
import { FormOportunidade } from "@/components/funil/form-oportunidade";
import { FormMensalidade } from "@/components/mensalidades/form-mensalidade";
import { TabelaMensalidades } from "@/components/mensalidades/tabela-mensalidades";
import { PageHeader } from "@/components/page-header";
import { FormProjeto } from "@/components/projetos/form-projeto";
import { TabelaProjetos } from "@/components/projetos/tabela-projetos";
import { LinhaDoTempo } from "@/components/relacionamento/linha-do-tempo";
import { FormTarefa } from "@/components/tarefas/form-tarefa";
import { ListaTarefas } from "@/components/tarefas/lista-tarefas";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { FormVenda } from "@/components/vendas/form-venda";
import {
  buscarCliente,
  listarMensalidades,
  listarOpcoesDeClientes,
  listarAtividades,
  listarOpcoesDeServicos,
  listarOportunidades,
  listarTarefas,
  NaoEncontrado,
} from "@/lib/data";
import { formatarData, hoje, paraISO } from "@/lib/datas";
import { formatarMoeda } from "@/lib/dinheiro";
import { ROTULO_ETAPA, ROTULO_STATUS_CLIENTE } from "@/lib/rotulos";
import { excluirClienteAction } from "../actions";

export const metadata: Metadata = { title: "Ficha do cliente" };

async function carregar(id: string) {
  try {
    return await buscarCliente(id);
  } catch (erro) {
    if (erro instanceof NaoEncontrado) notFound(); // mostra a página 404
    throw erro;
  }
}

export default async function FichaClientePage({ params }: PageProps<"/clientes/[id]">) {
  const { id } = await params;
  const [cliente, mensalidades, oportunidades, atividades, tarefas, clientes, servicos] = await Promise.all([
    carregar(id),
    // Reaproveita listarMensalidades para já vir com o próximo vencimento.
    listarMensalidades({ clienteId: id }),
    listarOportunidades({ clienteId: id }),
    listarAtividades({ clienteId: id }),
    listarTarefas({ clienteId: id }),
    listarOpcoesDeClientes(),
    listarOpcoesDeServicos(),
  ]);
  const hojeISO = paraISO(hoje()); // depois das consultas: o relógio já pode ser lido
  const opcoes = { clientes, servicos };
  // As tabelas esperam projetos com cliente+serviço; aqui o cliente é sempre este.
  const projetos = cliente.projetos.map((p) => ({
    ...p,
    cliente: { id: cliente.id, nome: cliente.nome, empresa: cliente.empresa },
  }));

  const mrr = mensalidades
    .filter((m) => m.status === "ativa")
    .reduce((soma, m) => soma + m.valorMensal, 0);
  const totalProjetos = projetos.reduce((soma, p) => soma + p.valor, 0);
  const temHistorico = projetos.length > 0 || mensalidades.length > 0;

  // Resumo "o que este cliente comprou": projetos + mensalidades ativas.
  const contratados = [
    ...projetos.map((p) => ({ chave: p.id, nome: p.servico.nome, valor: p.valor, mensal: false })),
    ...mensalidades
      .filter((m) => m.status === "ativa")
      .map((m) => ({ chave: m.id, nome: m.servico?.nome ?? m.descricao, valor: m.valorMensal, mensal: true })),
  ];

  return (
    <>
      <Link
        href="/clientes"
        className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeftIcon className="size-4" /> Clientes
      </Link>

      <PageHeader
        titulo={
          <span className="flex flex-wrap items-center gap-3">
            {cliente.empresa ?? cliente.nome}
            <StatusBadge status={cliente.status} rotulo={ROTULO_STATUS_CLIENTE[cliente.status]} />
          </span>
        }
        descricao={[cliente.empresa ? cliente.nome : null, cliente.segmento].filter(Boolean).join(" · ")}
        acoes={
          <>
            <FormVenda
              {...opcoes}
              clienteIdInicial={cliente.id}
              gatilho={
                <Button>
                  <HandCoinsIcon /> Registrar venda
                </Button>
              }
            />
            <FormCliente
              cliente={cliente}
              gatilho={
                <Button variant="outline">
                  <PencilIcon /> Editar
                </Button>
              }
            />
            <ConfirmarExclusao
              acao={excluirClienteAction.bind(null, cliente.id)}
              titulo="Excluir cliente?"
              descricao={
                temHistorico
                  ? "Este cliente tem projetos ou mensalidades e não pode ser excluído. Marque-o como Encerrado."
                  : "Esta ação não pode ser desfeita."
              }
              redirecionarPara="/clientes"
              gatilho={
                <Button variant="ghost" aria-label="Excluir cliente">
                  <Trash2Icon />
                </Button>
              }
            />
          </>
        }
      />

      <dl className="mb-8 grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border lg:grid-cols-4">
        <Info rotulo="MRR do cliente">{mrr ? formatarMoeda(mrr) : "—"}</Info>
        <Info rotulo="Projetos (valor total)">
          {projetos.length} · {formatarMoeda(totalProjetos)}
        </Info>
        <Info rotulo="Cliente desde">{formatarData(cliente.clienteDesde)}</Info>
        <Info rotulo="Contato">
          <span className="grid gap-0.5 text-sm font-normal">
            {cliente.whatsapp && (
              <a
                href={`https://wa.me/55${cliente.whatsapp.replace(/\D/g, "")}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1.5 hover:underline"
              >
                <PhoneIcon className="size-3.5" /> {cliente.whatsapp}
              </a>
            )}
            {cliente.email && (
              <a href={`mailto:${cliente.email}`} className="flex items-center gap-1.5 truncate hover:underline">
                <MailIcon className="size-3.5" /> {cliente.email}
              </a>
            )}
            {!cliente.whatsapp && !cliente.email && "—"}
          </span>
        </Info>
      </dl>

      <section className="mb-8">
        <h2 className="mb-2 text-sm font-medium">Serviços contratados</h2>
        {contratados.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Nada vendido ainda. Use <span className="font-medium text-foreground">Registrar venda</span> para
            marcar os serviços.
          </p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {contratados.map((item) => (
              <li
                key={item.chave}
                className="flex items-center gap-2 rounded-md border bg-card px-2.5 py-1.5 text-sm"
              >
                <span className={item.mensal ? "size-2 rounded-full bg-marca" : "size-2 rounded-sm bg-muted-foreground"} aria-hidden />
                {item.nome}
                <span className="text-xs text-muted-foreground tabular-nums">
                  {formatarMoeda(item.valor)}
                  {item.mensal ? "/mês" : ""}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {cliente.observacoes && (
        <section className="mb-8">
          <h2 className="mb-2 text-sm font-medium">Observações</h2>
          <p className="max-w-3xl text-sm whitespace-pre-line text-muted-foreground">{cliente.observacoes}</p>
        </section>
      )}

      {/* Relacionamento: o que aconteceu (linha do tempo) e o que falta fazer (tarefas). */}
      <div className="mb-8 grid gap-6 xl:grid-cols-3">
        <section className="xl:col-span-2">
          <h2 className="mb-3 text-base font-semibold">Linha do tempo</h2>
          <LinhaDoTempo clienteId={cliente.id} atividades={atividades} hojeISO={hojeISO} />
        </section>
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold">Tarefas</h2>
            <FormTarefa
              clientes={clientes}
              clienteIdInicial={cliente.id}
              hojeISO={hojeISO}
              gatilho={
                <Button variant="outline" size="sm">
                  <PlusIcon /> Tarefa
                </Button>
              }
            />
          </div>
          <div className="rounded-xl border bg-card px-3">
            <ListaTarefas
              tarefas={tarefas}
              opcoes={{ clientes }}
              hojeISO={hojeISO}
              mostrarCliente={false}
              vazio="Nenhuma tarefa pendente com este cliente."
            />
          </div>
        </section>
      </div>

      <Secao
        titulo="Oportunidades"
        acao={
          <FormOportunidade
            clientes={clientes}
            clienteIdInicial={cliente.id}
            gatilho={
              <Button variant="outline" size="sm">
                <PlusIcon /> Oportunidade
              </Button>
            }
          />
        }
      >
        {oportunidades.length ? (
          <ul className="divide-y rounded-lg border">
            {oportunidades.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium">{o.titulo}</p>
                  <p className="text-xs text-muted-foreground">
                    {o.origem ? `${o.origem} · ` : ""}
                    {o.fechadaEm ? `fechada em ${formatarData(o.fechadaEm)}` : `há ${o.diasNaEtapa}d nesta etapa`}
                    {o.motivoPerda ? ` · ${o.motivoPerda}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm tabular-nums">
                    {formatarMoeda(o.valor)}
                    {o.valorMensal > 0 && <span className="text-marca-suave"> + {formatarMoeda(o.valorMensal)}/mês</span>}
                  </span>
                  <StatusBadge status={o.etapa} rotulo={ROTULO_ETAPA[o.etapa]} />
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <EstadoVazio titulo="Nenhuma oportunidade para este cliente" />
        )}
      </Secao>

      <Secao
        titulo="Projetos"
        acao={
          <FormProjeto
            {...opcoes}
            clienteIdInicial={cliente.id}
            gatilho={
              <Button variant="outline" size="sm">
                <PlusIcon /> Projeto
              </Button>
            }
          />
        }
      >
        {projetos.length ? (
          <TabelaProjetos projetos={projetos} opcoes={opcoes} mostrarCliente={false} />
        ) : (
          <EstadoVazio titulo="Nenhum projeto para este cliente" />
        )}
      </Secao>

      <Secao
        titulo="Mensalidades"
        acao={
          <FormMensalidade
            {...opcoes}
            clienteIdInicial={cliente.id}
            gatilho={
              <Button variant="outline" size="sm">
                <PlusIcon /> Mensalidade
              </Button>
            }
          />
        }
      >
        {mensalidades.length ? (
          <TabelaMensalidades mensalidades={mensalidades} opcoes={opcoes} mostrarCliente={false} />
        ) : (
          <EstadoVazio titulo="Nenhuma mensalidade para este cliente" />
        )}
      </Secao>
    </>
  );
}

function Info({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <div className="min-w-0 bg-card px-4 py-3">
      <dt className="text-xs text-muted-foreground">{rotulo}</dt>
      <dd className="mt-1 font-semibold tabular-nums">{children}</dd>
    </div>
  );
}

function Secao({ titulo, acao, children }: { titulo: string; acao: ReactNode; children: ReactNode }) {
  return (
    <section className="mb-8">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-base font-semibold">{titulo}</h2>
        {acao}
      </div>
      {children}
    </section>
  );
}
