"use client";

import { PencilIcon, Trash2Icon } from "lucide-react";
import Link from "next/link";
import { startTransition, useOptimistic } from "react";
import { toast } from "sonner";
import { concluirTarefaAction, excluirTarefaAction } from "@/app/(painel)/tarefas/actions";
import { ConfirmarExclusao } from "@/components/confirmar-exclusao";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import type { TarefaListada } from "@/lib/data";
import { formatarData } from "@/lib/datas";
import { cn } from "@/lib/utils";
import { FormTarefa, type OpcoesTarefa } from "./form-tarefa";

/** "atrasada há 2d", "hoje", "amanhã", "em 5 dias" ou a data. */
export function prazoDaTarefa(dias: number, vencimento: Date) {
  if (dias < 0) return { texto: `atrasada há ${-dias}d`, tom: "atrasada" as const };
  if (dias === 0) return { texto: "hoje", tom: "hoje" as const };
  if (dias === 1) return { texto: "amanhã", tom: "normal" as const };
  if (dias <= 7) return { texto: `em ${dias} dias`, tom: "normal" as const };
  return { texto: formatarData(vencimento), tom: "normal" as const };
}

/**
 * Lista com checkbox. Marcar é otimista (risca na hora); se o servidor
 * recusar, desfaz sozinho.
 */
export function ListaTarefas({
  tarefas,
  opcoes,
  hojeISO,
  mostrarCliente = true,
  vazio = "Nenhuma tarefa.",
}: {
  tarefas: TarefaListada[];
  opcoes: OpcoesTarefa;
  hojeISO: string;
  mostrarCliente?: boolean;
  vazio?: string;
}) {
  const [lista, marcarOtimista] = useOptimistic(
    tarefas,
    (atual, { id, concluida }: { id: string; concluida: boolean }) =>
      atual.map((t) => (t.id === id ? { ...t, concluida } : t)),
  );

  function alternar(id: string, concluida: boolean) {
    startTransition(async () => {
      marcarOtimista({ id, concluida });
      const resultado = await concluirTarefaAction(id, concluida);
      if (resultado.ok) toast.success(resultado.mensagem);
      else toast.error(resultado.mensagem);
    });
  }

  if (lista.length === 0) return <p className="py-6 text-center text-sm text-muted-foreground">{vazio}</p>;

  return (
    <ul className="divide-y">
      {lista.map((t) => {
        const prazo = prazoDaTarefa(t.diasParaVencer, t.vencimento);
        const idCheck = `tarefa-${t.id}`;
        return (
          <li key={t.id} className="group flex items-start gap-3 py-2.5">
            <Checkbox
              id={idCheck}
              checked={t.concluida}
              onCheckedChange={(v) => alternar(t.id, v === true)}
              className="mt-0.5"
              aria-label={t.concluida ? `Reabrir: ${t.titulo}` : `Concluir: ${t.titulo}`}
            />
            <div className="min-w-0 flex-1">
              <label
                htmlFor={idCheck}
                className={cn("block cursor-pointer text-sm", t.concluida && "text-muted-foreground line-through")}
              >
                {t.titulo}
              </label>
              <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                {!t.concluida && (
                  <span
                    className={cn(
                      "tabular-nums",
                      prazo.tom === "atrasada" && "font-medium text-destructive",
                      prazo.tom === "hoje" && "font-medium text-marca-suave",
                    )}
                  >
                    {prazo.texto}
                  </span>
                )}
                {mostrarCliente && t.cliente && (
                  <Link href={`/clientes/${t.cliente.id}`} className="truncate hover:underline">
                    {t.cliente.empresa ?? t.cliente.nome}
                  </Link>
                )}
              </p>
            </div>
            {/* Escondidos só no desktop (aparecem ao passar o mouse); no celular, sempre visíveis. */}
            <div className="flex shrink-0 transition-opacity focus-within:opacity-100 md:opacity-0 md:group-hover:opacity-100">
              <FormTarefa
                tarefa={t}
                {...opcoes}
                hojeISO={hojeISO}
                gatilho={
                  <Button variant="ghost" size="icon-xs" aria-label={`Editar ${t.titulo}`}>
                    <PencilIcon />
                  </Button>
                }
              />
              <ConfirmarExclusao
                acao={excluirTarefaAction.bind(null, t.id)}
                titulo="Excluir tarefa?"
                descricao={t.titulo}
                gatilho={
                  <Button variant="ghost" size="icon-xs" aria-label={`Excluir ${t.titulo}`}>
                    <Trash2Icon />
                  </Button>
                }
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
