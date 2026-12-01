import { ExternalLinkIcon, PencilIcon } from "lucide-react";
import Link from "next/link";
import { excluirProjetoAction } from "@/app/(painel)/projetos/actions";
import { ConfirmarExclusao } from "@/components/confirmar-exclusao";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { ProjetoListado } from "@/lib/data";
import { formatarData } from "@/lib/datas";
import { formatarMoeda } from "@/lib/dinheiro";
import { ROTULO_STATUS_PROJETO } from "@/lib/rotulos";
import { FormProjeto, type OpcoesProjeto } from "./form-projeto";

/** Tabela de projetos — usada na página Projetos e na ficha do cliente. */
export function TabelaProjetos({
  projetos,
  opcoes,
  mostrarCliente = true,
}: {
  projetos: ProjetoListado[];
  opcoes: OpcoesProjeto;
  mostrarCliente?: boolean;
}) {
  return (
    <div className="rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Projeto</TableHead>
            {mostrarCliente && <TableHead className="hidden md:table-cell">Cliente</TableHead>}
            <TableHead>Status</TableHead>
            <TableHead className="hidden sm:table-cell">Entrega</TableHead>
            <TableHead className="text-right">Valor</TableHead>
            <TableHead className="w-24">
              <span className="sr-only">Ações</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {projetos.map((p) => (
            <TableRow key={p.id}>
              <TableCell className="max-w-xs whitespace-normal">
                <span className="font-medium">{p.titulo}</span>
                <span className="block text-xs text-muted-foreground">{p.servico.nome}</span>
              </TableCell>
              {mostrarCliente && (
                <TableCell className="hidden md:table-cell">
                  <Link href={`/clientes/${p.cliente.id}`} className="hover:underline">
                    {p.cliente.empresa ?? p.cliente.nome}
                  </Link>
                </TableCell>
              )}
              <TableCell>
                <StatusBadge status={p.status} rotulo={ROTULO_STATUS_PROJETO[p.status]} />
              </TableCell>
              <TableCell className="hidden text-muted-foreground tabular-nums sm:table-cell">
                {formatarData(p.dataEntrega)}
              </TableCell>
              <TableCell className="text-right tabular-nums">{formatarMoeda(p.valor)}</TableCell>
              <TableCell>
                <div className="flex justify-end">
                  {p.linkDoProjeto && (
                    <Button variant="ghost" size="icon-sm" asChild>
                      <a href={p.linkDoProjeto} target="_blank" rel="noreferrer" aria-label="Abrir link do projeto">
                        <ExternalLinkIcon />
                      </a>
                    </Button>
                  )}
                  <FormProjeto
                    projeto={p}
                    {...opcoes}
                    gatilho={
                      <Button variant="ghost" size="icon-sm" aria-label={`Editar ${p.titulo}`}>
                        <PencilIcon />
                      </Button>
                    }
                  />
                  <ConfirmarExclusao
                    acao={excluirProjetoAction.bind(null, p.id)}
                    titulo={`Excluir "${p.titulo}"?`}
                    descricao="O projeto sai do histórico e do faturamento. Esta ação não pode ser desfeita."
                  />
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
