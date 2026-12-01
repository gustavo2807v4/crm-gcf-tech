import { HandCoinsIcon, PencilIcon, PlusIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { FormCliente } from "@/components/clientes/form-cliente";
import { ConfirmarExclusao } from "@/components/confirmar-exclusao";
import { EstadoVazio } from "@/components/estado-vazio";
import { Filtros } from "@/components/filtros";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { FormVenda } from "@/components/vendas/form-venda";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { StatusCliente } from "@/generated/prisma/enums";
import { listarClientes, listarOpcoesDeClientes, listarOpcoesDeServicos } from "@/lib/data";
import { formatarMoeda } from "@/lib/dinheiro";
import { texto, valorDoEnum } from "@/lib/params";
import { ROTULO_STATUS_CLIENTE } from "@/lib/rotulos";
import { excluirClienteAction } from "./actions";

export const metadata: Metadata = { title: "Clientes" };

export default async function ClientesPage({ searchParams }: PageProps<"/clientes">) {
  const params = await searchParams;
  const busca = texto(params.busca);
  const status = valorDoEnum(params.status, StatusCliente);
  const [clientes, opcoesClientes, servicos] = await Promise.all([
    listarClientes({ busca, status }),
    listarOpcoesDeClientes(),
    listarOpcoesDeServicos(),
  ]);

  return (
    <>
      <PageHeader
        titulo="Clientes"
        descricao="Todos os clientes e prospects da GCF Tech."
        acoes={
          <>
            <FormVenda
              clientes={opcoesClientes}
              servicos={servicos}
              gatilho={
                <Button variant="outline">
                  <HandCoinsIcon /> Registrar venda
                </Button>
              }
            />
            <FormCliente
              gatilho={
                <Button>
                  <PlusIcon /> Novo cliente
                </Button>
              }
            />
          </>
        }
      />

      <Filtros
        busca={{ valor: busca }}
        placeholderBusca="Buscar por nome, empresa, segmento…"
        selects={[
          {
            parametro: "status",
            rotulo: "Status",
            valor: status,
            opcoes: Object.entries(ROTULO_STATUS_CLIENTE).map(([valor, rotulo]) => ({ valor, rotulo })),
          },
        ]}
      />

      {clientes.length === 0 ? (
        <EstadoVazio titulo="Nenhum cliente encontrado">
          {busca || status ? "Tente outros filtros." : "Cadastre o primeiro cliente no botão acima."}
        </EstadoVazio>
      ) : (
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Cliente</TableHead>
                <TableHead className="hidden md:table-cell">Segmento</TableHead>
                <TableHead className="hidden lg:table-cell">Contato</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="hidden xl:table-cell">Serviços contratados</TableHead>
                <TableHead className="text-right">MRR</TableHead>
                <TableHead className="w-28">
                  <span className="sr-only">Ações</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {clientes.map((c) => (
                <TableRow key={c.id}>
                  <TableCell>
                    <Link href={`/clientes/${c.id}`} className="group block">
                      <span className="font-medium group-hover:underline">{c.empresa ?? c.nome}</span>
                      {c.empresa && (
                        <span className="block text-xs text-muted-foreground">{c.nome}</span>
                      )}
                    </Link>
                  </TableCell>
                  <TableCell className="hidden text-muted-foreground md:table-cell">
                    {c.segmento ?? "—"}
                  </TableCell>
                  <TableCell className="hidden text-muted-foreground lg:table-cell">
                    {c.whatsapp ?? c.email ?? "—"}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={c.status} rotulo={ROTULO_STATUS_CLIENTE[c.status]} />
                  </TableCell>
                  <TableCell className="hidden max-w-xs xl:table-cell">
                    <ListaServicos nomes={c.servicosContratados} />
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {c.mrr ? formatarMoeda(c.mrr) : <span className="text-muted-foreground">—</span>}
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end">
                      <FormVenda
                        clientes={opcoesClientes}
                        servicos={servicos}
                        clienteIdInicial={c.id}
                        gatilho={
                          <Button variant="ghost" size="icon-sm" aria-label={`Registrar venda para ${c.empresa ?? c.nome}`}>
                            <HandCoinsIcon />
                          </Button>
                        }
                      />
                      <FormCliente
                        cliente={c}
                        gatilho={
                          <Button variant="ghost" size="icon-sm" aria-label={`Editar ${c.nome}`}>
                            <PencilIcon />
                          </Button>
                        }
                      />
                      <ConfirmarExclusao
                        acao={excluirClienteAction.bind(null, c.id)}
                        titulo={`Excluir ${c.empresa ?? c.nome}?`}
                        descricao="Esta ação não pode ser desfeita. Clientes com projetos ou mensalidades não podem ser excluídos — marque-os como Encerrado."
                      />
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </>
  );
}

/** Até 3 serviços como selos; o resto vira "+N". */
function ListaServicos({ nomes }: { nomes: string[] }) {
  if (nomes.length === 0) return <span className="text-muted-foreground">—</span>;
  const visiveis = nomes.slice(0, 3);
  return (
    <span className="flex flex-wrap gap-1" title={nomes.join(", ")}>
      {visiveis.map((n) => (
        <span key={n} className="rounded bg-muted px-1.5 py-0.5 text-xs whitespace-nowrap">
          {n}
        </span>
      ))}
      {nomes.length > 3 && <span className="text-xs text-muted-foreground">+{nomes.length - 3}</span>}
    </span>
  );
}
