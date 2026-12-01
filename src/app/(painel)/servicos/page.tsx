import { PencilIcon, PlusIcon } from "lucide-react";
import type { Metadata } from "next";
import { ConfirmarExclusao } from "@/components/confirmar-exclusao";
import { EstadoVazio } from "@/components/estado-vazio";
import { Filtros } from "@/components/filtros";
import { PageHeader } from "@/components/page-header";
import { FormServico } from "@/components/servicos/form-servico";
import { ValorEditavel } from "@/components/valor-editavel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TipoServico } from "@/generated/prisma/enums";
import { listarServicos } from "@/lib/data";
import { valorDoEnum } from "@/lib/params";
import { ROTULO_TIPO_SERVICO } from "@/lib/rotulos";
import { alterarPrecoServicoAction, excluirServicoAction } from "./actions";

export const metadata: Metadata = { title: "Serviços" };

export default async function ServicosPage({ searchParams }: PageProps<"/servicos">) {
  const tipo = valorDoEnum((await searchParams).tipo, TipoServico);
  const servicos = await listarServicos({ tipo });

  return (
    <>
      <PageHeader
        titulo="Serviços"
        descricao="Catálogo do que a GCF Tech vende. Clique num preço para alterá-lo."
        acoes={
          <FormServico
            gatilho={
              <Button>
                <PlusIcon /> Novo serviço
              </Button>
            }
          />
        }
      />

      <Filtros
        selects={[
          {
            parametro: "tipo",
            rotulo: "Tipo",
            valor: tipo,
            opcoes: Object.entries(ROTULO_TIPO_SERVICO).map(([valor, rotulo]) => ({ valor, rotulo })),
          },
        ]}
      />

      {servicos.length === 0 ? (
        <EstadoVazio titulo="Nenhum serviço no catálogo" />
      ) : (
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Serviço</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead className="text-right">Preço padrão</TableHead>
                <TableHead className="hidden text-right sm:table-cell">Em uso</TableHead>
                <TableHead className="w-20">
                  <span className="sr-only">Ações</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {servicos.map((s) => (
                <TableRow key={s.id}>
                  <TableCell className="max-w-md whitespace-normal">
                    <span className="font-medium">{s.nome}</span>
                    {s.descricao && (
                      <span className="block text-xs text-muted-foreground">{s.descricao}</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant={s.tipo === "mensal" ? "secondary" : "outline"}>
                      {ROTULO_TIPO_SERVICO[s.tipo]}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <ValorEditavel
                      valor={s.precoPadrao}
                      acao={alterarPrecoServicoAction.bind(null, s.id)}
                      rotulo={s.nome}
                      mensal={s.tipo === "mensal"}
                    />
                  </TableCell>
                  <TableCell className="hidden text-right text-muted-foreground tabular-nums sm:table-cell">
                    {s.tipo === "mensal"
                      ? `${s.totalMensalidades} contrato(s)`
                      : `${s.totalProjetos} projeto(s)`}
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end">
                      <FormServico
                        servico={s}
                        gatilho={
                          <Button variant="ghost" size="icon-sm" aria-label={`Editar ${s.nome}`}>
                            <PencilIcon />
                          </Button>
                        }
                      />
                      <ConfirmarExclusao
                        acao={excluirServicoAction.bind(null, s.id)}
                        titulo={`Excluir "${s.nome}"?`}
                        descricao="Serviços usados em projetos não podem ser excluídos. Mensalidades ligadas a ele apenas perdem o vínculo."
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
