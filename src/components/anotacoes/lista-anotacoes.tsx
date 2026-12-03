"use client";

import { PencilIcon, Trash2Icon } from "lucide-react";
import { startTransition, useOptimistic } from "react";
import { toast } from "sonner";
import { concluirAnotacaoAction, excluirAnotacaoAction } from "@/app/(painel)/anotacoes/actions";
import { ConfirmarExclusao } from "@/components/confirmar-exclusao";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import type { AnotacaoListada } from "@/lib/data";
import { cn } from "@/lib/utils";
import { EditarAnotacao, type OpcoesAnotacao, TIPOS } from "./form-anotacao";

const horaEDia = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Sao_Paulo",
});

/** "agora", "há 5 min", "há 3 h", "ontem" ou "02 de dez. 14:30". */
function quando(data: Date) {
  const minutos = Math.round((Date.now() - new Date(data).getTime()) / 60_000);
  if (minutos < 1) return "agora";
  if (minutos < 60) return `há ${minutos} min`;
  if (minutos < 24 * 60) return `há ${Math.round(minutos / 60)} h`;
  if (minutos < 48 * 60) return "ontem";
  return horaEDia.format(new Date(data));
}

/** Lista com checkbox otimista (marca na hora; se o servidor recusar, desfaz). */
export function ListaAnotacoes({
  anotacoes,
  opcoes,
  mostrarTipo,
  vazio = "Nada por aqui.",
}: {
  anotacoes: AnotacaoListada[];
  opcoes: OpcoesAnotacao;
  mostrarTipo?: boolean;
  vazio?: string;
}) {
  const [lista, marcarOtimista] = useOptimistic(
    anotacoes,
    (atual, { id, concluida }: { id: string; concluida: boolean }) =>
      atual.map((a) => (a.id === id ? { ...a, concluida } : a)),
  );

  function alternar(a: AnotacaoListada, concluida: boolean) {
    startTransition(async () => {
      marcarOtimista({ id: a.id, concluida });
      const r = await concluirAnotacaoAction(a.id, concluida, a.tipo);
      if (r.ok) toast.success(r.mensagem);
      else toast.error(r.mensagem);
    });
  }

  if (lista.length === 0) return <p className="py-6 text-center text-sm text-muted-foreground">{vazio}</p>;

  return (
    <ul className="divide-y">
      {lista.map((a) => {
        const idCheck = `anotacao-${a.id}`;
        const { icone: Icone, rotulo } = TIPOS[a.tipo];
        const acaoCheck = a.tipo === "ideia" ? (a.concluida ? "Reabrir ideia" : "Arquivar ideia") : a.concluida ? "Reabrir" : "Marcar como feito";
        return (
          <li key={a.id} className="group flex items-start gap-3 py-3">
            <Checkbox
              id={idCheck}
              checked={a.concluida}
              onCheckedChange={(v) => alternar(a, v === true)}
              className="mt-0.5"
              aria-label={`${acaoCheck}: ${a.texto.slice(0, 60)}`}
              title={acaoCheck}
            />
            <div className="min-w-0 flex-1">
              <label
                htmlFor={idCheck}
                className={cn(
                  "block cursor-pointer text-sm break-words whitespace-pre-wrap",
                  a.concluida && "text-muted-foreground line-through",
                )}
              >
                {a.texto}
              </label>
              <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                {mostrarTipo && (
                  <span className="inline-flex items-center gap-1">
                    <Icone className="size-3" /> {rotulo}
                  </span>
                )}
                {/* O relógio do servidor e o do navegador podem diferir uns segundos. */}
                <span className="tabular-nums" title={horaEDia.format(new Date(a.criadoEm))} suppressHydrationWarning>
                  {quando(a.criadoEm)}
                </span>
                {a.projeto && (
                  <span className="max-w-full truncate rounded bg-muted px-1.5 py-0.5 text-foreground/80">
                    {a.projeto.titulo} · {a.projeto.cliente.empresa ?? a.projeto.cliente.nome}
                  </span>
                )}
              </p>
            </div>
            {/* Desktop: aparecem ao passar o mouse. Celular: sempre visíveis. */}
            <div className="flex shrink-0 transition-opacity focus-within:opacity-100 md:opacity-0 md:group-hover:opacity-100">
              <EditarAnotacao
                anotacao={a}
                {...opcoes}
                gatilho={
                  <Button variant="ghost" size="icon-xs" aria-label="Editar anotação">
                    <PencilIcon />
                  </Button>
                }
              />
              <ConfirmarExclusao
                acao={excluirAnotacaoAction.bind(null, a.id)}
                titulo="Excluir anotação?"
                descricao={a.texto.length > 120 ? `${a.texto.slice(0, 120)}…` : a.texto}
                gatilho={
                  <Button variant="ghost" size="icon-xs" aria-label="Excluir anotação">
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
