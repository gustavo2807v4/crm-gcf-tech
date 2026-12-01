"use client";

import { CalendarIcon, ExternalLinkIcon, MoreHorizontalIcon, PencilIcon } from "lucide-react";
import Link from "next/link";
import { type DragEvent, startTransition, useOptimistic, useState } from "react";
import { toast } from "sonner";
import { moverProjeto } from "@/app/(painel)/projetos/actions";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { StatusProjeto } from "@/generated/prisma/enums";
import type { ProjetoListado } from "@/lib/data";
import { formatarData } from "@/lib/datas";
import { formatarMoeda } from "@/lib/dinheiro";
import { ROTULO_STATUS_PROJETO } from "@/lib/rotulos";
import { cn } from "@/lib/utils";
import { FormProjeto, type OpcoesProjeto } from "./form-projeto";

const COLUNAS: StatusProjeto[] = ["em_andamento", "pausado", "entregue"];

const COR_COLUNA: Record<StatusProjeto, string> = {
  em_andamento: "bg-info",
  pausado: "bg-atencao",
  entregue: "bg-positivo",
};

/**
 * Kanban: arraste o card (desktop) ou use o menu "⋯ > Mover para" (teclado
 * e celular). `useOptimistic` move o card na hora; se o servidor recusar,
 * o React volta o card ao lugar sozinho.
 */
export function KanbanProjetos({
  projetos,
  opcoes,
}: {
  projetos: ProjetoListado[];
  opcoes: OpcoesProjeto;
}) {
  const [lista, moverOtimista] = useOptimistic(
    projetos,
    (atual, { id, status }: { id: string; status: StatusProjeto }) =>
      atual.map((p) => (p.id === id ? { ...p, status } : p)),
  );
  const [sobre, setSobre] = useState<StatusProjeto | null>(null);

  function mover(id: string, status: StatusProjeto) {
    const projeto = lista.find((p) => p.id === id);
    if (!projeto || projeto.status === status) return;
    startTransition(async () => {
      moverOtimista({ id, status });
      const resultado = await moverProjeto(id, status);
      if (resultado.ok) toast.success(resultado.mensagem);
      else toast.error(resultado.mensagem);
    });
  }

  function aoSoltar(evento: DragEvent, status: StatusProjeto) {
    evento.preventDefault();
    setSobre(null);
    mover(evento.dataTransfer.getData("text/plain"), status);
  }

  return (
    <div className="grid gap-4 md:grid-cols-3">
      {COLUNAS.map((status) => {
        const cards = lista.filter((p) => p.status === status);
        const total = cards.reduce((soma, p) => soma + p.valor, 0);
        return (
          <section
            key={status}
            aria-label={ROTULO_STATUS_PROJETO[status]}
            onDragOver={(e) => {
              e.preventDefault();
              setSobre(status);
            }}
            onDragLeave={() => setSobre(null)}
            onDrop={(e) => aoSoltar(e, status)}
            className={cn(
              "flex min-h-40 flex-col gap-2 rounded-lg border bg-muted/40 p-2 transition-colors",
              sobre === status && "border-marca bg-marca/5",
            )}
          >
            <header className="flex items-center justify-between px-1 py-1">
              <h2 className="flex items-center gap-2 text-sm font-medium">
                <span className={cn("size-2 rounded-full", COR_COLUNA[status])} aria-hidden />
                {ROTULO_STATUS_PROJETO[status]}
                <span className="text-muted-foreground tabular-nums">{cards.length}</span>
              </h2>
              <span className="text-xs text-muted-foreground tabular-nums">{formatarMoeda(total)}</span>
            </header>

            {cards.map((p) => (
              <article
                key={p.id}
                draggable
                onDragStart={(e) => e.dataTransfer.setData("text/plain", p.id)}
                className="cursor-grab rounded-md border bg-card p-3 shadow-xs active:cursor-grabbing"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm leading-snug font-medium">{p.titulo}</p>
                    <Link
                      href={`/clientes/${p.cliente.id}`}
                      className="text-xs text-muted-foreground hover:underline"
                    >
                      {p.cliente.empresa ?? p.cliente.nome}
                    </Link>
                  </div>
                  <MenuCard projeto={p} opcoes={opcoes} aoMover={(s) => mover(p.id, s)} />
                </div>
                <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                  <span className="flex items-center gap-1 tabular-nums">
                    <CalendarIcon className="size-3.5" />
                    {formatarData(p.dataEntrega)}
                  </span>
                  <span className="font-medium text-foreground tabular-nums">{formatarMoeda(p.valor)}</span>
                </div>
              </article>
            ))}
            {cards.length === 0 && (
              <p className="px-1 py-6 text-center text-xs text-muted-foreground">Arraste projetos para cá</p>
            )}
          </section>
        );
      })}
    </div>
  );
}

function MenuCard({
  projeto,
  opcoes,
  aoMover,
}: {
  projeto: ProjetoListado;
  opcoes: OpcoesProjeto;
  aoMover: (status: StatusProjeto) => void;
}) {
  return (
    <div className="flex shrink-0">
      {projeto.linkDoProjeto && (
        <Button variant="ghost" size="icon-xs" asChild>
          <a href={projeto.linkDoProjeto} target="_blank" rel="noreferrer" aria-label="Abrir link do projeto">
            <ExternalLinkIcon />
          </a>
        </Button>
      )}
      <FormProjeto
        projeto={projeto}
        {...opcoes}
        gatilho={
          <Button variant="ghost" size="icon-xs" aria-label={`Editar ${projeto.titulo}`}>
            <PencilIcon />
          </Button>
        }
      />
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon-xs" aria-label="Mover projeto">
            <MoreHorizontalIcon />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>Mover para</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {COLUNAS.filter((s) => s !== projeto.status).map((s) => (
            <DropdownMenuItem key={s} onSelect={() => aoMover(s)}>
              {ROTULO_STATUS_PROJETO[s]}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
