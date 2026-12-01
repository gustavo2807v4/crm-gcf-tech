import { KanbanSquareIcon, ListIcon, PlusIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { EstadoVazio } from "@/components/estado-vazio";
import { Filtros } from "@/components/filtros";
import { PageHeader } from "@/components/page-header";
import { FormProjeto } from "@/components/projetos/form-projeto";
import { KanbanProjetos } from "@/components/projetos/kanban-projetos";
import { TabelaProjetos } from "@/components/projetos/tabela-projetos";
import { Button } from "@/components/ui/button";
import { StatusProjeto } from "@/generated/prisma/enums";
import { listarOpcoesDeClientes, listarOpcoesDeServicos, listarProjetos } from "@/lib/data";
import { texto, valorDoEnum } from "@/lib/params";
import { ROTULO_STATUS_PROJETO } from "@/lib/rotulos";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Projetos" };

export default async function ProjetosPage({ searchParams }: PageProps<"/projetos">) {
  const params = await searchParams;
  const visao = texto(params.visao) === "kanban" ? "kanban" : "tabela";
  const busca = texto(params.busca);
  const status = valorDoEnum(params.status, StatusProjeto);
  const clienteId = texto(params.cliente);

  // Três consultas independentes: Promise.all roda as três em paralelo.
  const [projetos, clientes, servicos] = await Promise.all([
    listarProjetos({ busca, clienteId, status: visao === "kanban" ? undefined : status }),
    listarOpcoesDeClientes(),
    listarOpcoesDeServicos(),
  ]);
  const opcoes = { clientes, servicos };

  // Links da troca de visão preservam os filtros atuais.
  const linkVisao = (v: string) => {
    const p = new URLSearchParams();
    if (busca) p.set("busca", busca);
    if (clienteId) p.set("cliente", clienteId);
    if (status && v === "tabela") p.set("status", status);
    if (v === "kanban") p.set("visao", "kanban");
    return `/projetos${p.size ? `?${p}` : ""}`;
  };

  return (
    <>
      <PageHeader
        titulo="Projetos"
        descricao="Serviços em andamento e entregues para os clientes."
        acoes={
          <>
            <div className="flex rounded-lg border p-0.5" role="group" aria-label="Visualização">
              {(
                [
                  ["tabela", "Tabela", ListIcon],
                  ["kanban", "Kanban", KanbanSquareIcon],
                ] as const
              ).map(([v, rotulo, Icone]) => (
                <Link
                  key={v}
                  href={linkVisao(v)}
                  aria-current={visao === v ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-1.5 rounded-md px-2.5 py-1 text-sm text-muted-foreground",
                    visao === v && "bg-muted font-medium text-foreground",
                  )}
                >
                  <Icone className="size-4" /> {rotulo}
                </Link>
              ))}
            </div>
            <FormProjeto
              {...opcoes}
              gatilho={
                <Button>
                  <PlusIcon /> Novo projeto
                </Button>
              }
            />
          </>
        }
      />

      <Filtros
        busca={{ valor: busca }}
        placeholderBusca="Buscar pelo título…"
        selects={[
          // No kanban as colunas já são os status, então o filtro some.
          ...(visao === "tabela"
            ? [
                {
                  parametro: "status",
                  rotulo: "Status",
                  valor: status,
                  opcoes: Object.entries(ROTULO_STATUS_PROJETO).map(([valor, rotulo]) => ({ valor, rotulo })),
                },
              ]
            : []),
          {
            parametro: "cliente",
            rotulo: "Cliente",
            valor: clienteId,
            opcoes: clientes.map((c) => ({ valor: c.id, rotulo: c.empresa ?? c.nome })),
          },
        ]}
      />

      {visao === "kanban" ? (
        <KanbanProjetos projetos={projetos} opcoes={opcoes} />
      ) : projetos.length === 0 ? (
        <EstadoVazio titulo="Nenhum projeto encontrado">Ajuste os filtros ou crie um projeto.</EstadoVazio>
      ) : (
        <TabelaProjetos projetos={projetos} opcoes={opcoes} />
      )}
    </>
  );
}
