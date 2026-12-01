import { AlertCircleIcon, PencilIcon } from "lucide-react";
import Link from "next/link";
import { alterarValorMensalidadeAction, excluirMensalidadeAction } from "@/app/(painel)/mensalidades/actions";
import { ConfirmarExclusao } from "@/components/confirmar-exclusao";
import { StatusBadge } from "@/components/status-badge";
import { ValorEditavel } from "@/components/valor-editavel";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { MensalidadeListada } from "@/lib/data";
import { formatarData } from "@/lib/datas";
import { ROTULO_STATUS_MENSALIDADE } from "@/lib/rotulos";
import { cn } from "@/lib/utils";
import { BotaoStatusMensalidade } from "./botao-status";
import { CobrancaDoMes } from "./cobranca-do-mes";
import { FormMensalidade, type OpcoesMensalidade } from "./form-mensalidade";

/** Janela de "vence em breve" (dias). */
export const DIAS_ALERTA = 7;

function textoPrazo(dias: number) {
  if (dias === 0) return "vence hoje";
  if (dias === 1) return "vence amanhã";
  return `em ${dias} dias`;
}

export function TabelaMensalidades({
  mensalidades,
  opcoes,
  mostrarCliente = true,
}: {
  mensalidades: MensalidadeListada[];
  opcoes: OpcoesMensalidade;
  mostrarCliente?: boolean;
}) {
  return (
    <div className="rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            {mostrarCliente && <TableHead>Cliente</TableHead>}
            <TableHead>Descrição</TableHead>
            <TableHead className="text-right">Valor/mês</TableHead>
            <TableHead>Próximo vencimento</TableHead>
            <TableHead>Este mês</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="w-36">
              <span className="sr-only">Ações</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {mensalidades.map((m) => {
            const urgente =
              m.diasParaVencer !== null && m.diasParaVencer <= DIAS_ALERTA && m.cobranca?.situacao !== "atrasada";
            return (
              <TableRow
                key={m.id}
                className={cn(
                  urgente && "bg-atencao/5 hover:bg-atencao/10",
                  // Atrasada pesa mais que "vence logo": destaque vermelho.
                  m.cobranca?.situacao === "atrasada" && "bg-destructive/5 hover:bg-destructive/10",
                  m.status === "cancelada" && "text-muted-foreground",
                )}
              >
                {mostrarCliente && (
                  <TableCell>
                    <Link href={`/clientes/${m.cliente.id}`} className="font-medium hover:underline">
                      {m.cliente.empresa ?? m.cliente.nome}
                    </Link>
                  </TableCell>
                )}
                <TableCell className="max-w-xs whitespace-normal">
                  {m.descricao}
                  {m.servico && m.servico.nome !== m.descricao && (
                    <span className="block text-xs text-muted-foreground">{m.servico.nome}</span>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  <ValorEditavel
                    valor={m.valorMensal}
                    acao={alterarValorMensalidadeAction.bind(null, m.id)}
                    rotulo={mostrarCliente ? `${m.cliente.empresa ?? m.cliente.nome} — ${m.descricao}` : m.descricao}
                  />
                </TableCell>
                <TableCell className="tabular-nums">
                  {m.proximoVencimento ? (
                    <span className="flex flex-wrap items-center gap-x-2">
                      {formatarData(m.proximoVencimento)}
                      <span
                        className={cn(
                          "flex items-center gap-1 text-xs",
                          urgente ? "font-medium text-atencao" : "text-muted-foreground",
                        )}
                      >
                        {urgente && <AlertCircleIcon className="size-3.5" aria-hidden />}
                        {textoPrazo(m.diasParaVencer!)}
                      </span>
                    </span>
                  ) : (
                    <span className="text-xs">
                      {m.fim ? `encerrada em ${formatarData(m.fim)}` : "—"}
                    </span>
                  )}
                  <span className="block text-xs text-muted-foreground">todo dia {m.diaVencimento}</span>
                </TableCell>
                <TableCell>
                  <CobrancaDoMes mensalidade={m} />
                </TableCell>
                <TableCell>
                  <StatusBadge status={m.status} rotulo={ROTULO_STATUS_MENSALIDADE[m.status]} />
                </TableCell>
                <TableCell>
                  <div className="flex items-center justify-end gap-0.5">
                    <BotaoStatusMensalidade id={m.id} status={m.status} />
                    <FormMensalidade
                      mensalidade={m}
                      {...opcoes}
                      gatilho={
                        <Button variant="ghost" size="icon-sm" aria-label={`Editar ${m.descricao}`}>
                          <PencilIcon />
                        </Button>
                      }
                    />
                    <ConfirmarExclusao
                      acao={excluirMensalidadeAction.bind(null, m.id)}
                      titulo="Excluir mensalidade?"
                      descricao="Excluir apaga o contrato do histórico do MRR. Para encerrar um contrato, prefira Cancelar."
                    />
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
