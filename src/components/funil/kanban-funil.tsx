"use client";

import {
  AlarmClockIcon,
  ArrowRightIcon,
  CalendarIcon,
  CalendarXIcon,
  MessageCircleIcon,
  MoreHorizontalIcon,
  PencilIcon,
  PlusIcon,
  ThumbsDownIcon,
  TrophyIcon,
} from "lucide-react";
import Link from "next/link";
import { type DragEvent, startTransition, useOptimistic, useState } from "react";
import { toast } from "sonner";
import { moverOportunidadeAction } from "@/app/(painel)/funil/actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { FormVenda } from "@/components/vendas/form-venda";
import type { EtapaFunil } from "@/generated/prisma/enums";
import type { OportunidadeListada } from "@/lib/data";
import { formatarData } from "@/lib/datas";
import { formatarMoeda } from "@/lib/dinheiro";
import { ETAPAS_ABERTAS, MOTIVOS_PERDA, PROBABILIDADE_ETAPA, ROTULO_ETAPA } from "@/lib/rotulos";
import { cn } from "@/lib/utils";
import { FormOportunidade } from "./form-oportunidade";

const TODAS: EtapaFunil[] = [...ETAPAS_ABERTAS, "ganho", "perdido"];

const COR_ETAPA: Record<EtapaFunil, string> = {
  lead: "bg-muted-foreground",
  contato: "bg-info",
  proposta: "bg-marca",
  negociacao: "bg-atencao",
  ganho: "bg-positivo",
  perdido: "bg-destructive",
};

export type OpcoesFunil = {
  clientes: { id: string; nome: string; empresa: string | null }[];
  servicos: { id: string; nome: string; tipo: string; precoPadrao: number }[];
};

/**
 * Funil em kanban. Arraste o card (desktop) ou use "⋯ > Mover para"
 * (teclado e celular). `useOptimistic` move na hora; se o servidor
 * recusar, o card volta sozinho.
 *  - Soltar em PERDIDO pergunta o motivo.
 *  - Soltar em GANHO abre o "Registrar venda" com o cliente já escolhido.
 */
export function KanbanFunil({
  oportunidades,
  opcoes,
}: {
  oportunidades: OportunidadeListada[];
  opcoes: OpcoesFunil;
}) {
  const [lista, moverOtimista] = useOptimistic(
    oportunidades,
    (atual, { id, etapa }: { id: string; etapa: EtapaFunil }) =>
      atual.map((o) => (o.id === id ? { ...o, etapa, diasNaEtapa: 0, parada: false, previsaoVencida: false } : o)),
  );
  const [sobre, setSobre] = useState<EtapaFunil | null>(null);
  /** Oportunidade esperando o motivo da perda. */
  const [perdendo, setPerdendo] = useState<OportunidadeListada | null>(null);
  /** Oportunidade recém-ganha: abre o "Registrar venda" com o cliente e o valor negociado. */
  const [ganha, setGanha] = useState<OportunidadeListada | null>(null);

  function mover(id: string, etapa: EtapaFunil, motivoPerda?: string) {
    const oportunidade = lista.find((o) => o.id === id);
    if (!oportunidade || oportunidade.etapa === etapa) return;
    if (etapa === "perdido" && motivoPerda === undefined) {
      setPerdendo(oportunidade); // pergunta o motivo antes de mover
      return;
    }
    startTransition(async () => {
      moverOtimista({ id, etapa });
      const resultado = await moverOportunidadeAction(id, etapa, motivoPerda);
      if (!resultado.ok) {
        toast.error(resultado.mensagem);
        return;
      }
      if (etapa === "ganho") {
        toast.success("Negócio ganho! Agora registre o que foi vendido.");
        setGanha(oportunidade);
      } else {
        toast.success(resultado.mensagem);
      }
    });
  }

  function aoSoltar(evento: DragEvent, etapa: EtapaFunil) {
    evento.preventDefault();
    setSobre(null);
    mover(evento.dataTransfer.getData("text/plain"), etapa);
  }

  function coluna(etapa: EtapaFunil, compacta = false) {
    const cards = lista.filter((o) => o.etapa === etapa);
    const valor = cards.reduce((soma, o) => soma + o.valor, 0);
    const mensal = cards.reduce((soma, o) => soma + o.valorMensal, 0);
    const aberta = (ETAPAS_ABERTAS as readonly EtapaFunil[]).includes(etapa);

    return (
      <section
        key={etapa}
        aria-label={ROTULO_ETAPA[etapa]}
        onDragOver={(e) => {
          e.preventDefault();
          setSobre(etapa);
        }}
        onDragLeave={() => setSobre(null)}
        onDrop={(e) => aoSoltar(e, etapa)}
        className={cn(
          "flex min-h-40 flex-col gap-2 rounded-xl border bg-muted/30 p-2 transition-colors",
          sobre === etapa && "border-marca bg-marca/5",
          compacta && "min-h-24",
        )}
      >
        <header className="px-1.5 pt-1 pb-1.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              <span className={cn("size-2 rounded-full", COR_ETAPA[etapa])} aria-hidden />
              {ROTULO_ETAPA[etapa]}
              <span className="font-normal text-muted-foreground tabular-nums">{cards.length}</span>
            </h2>
            {aberta && (
              <span className="rounded-md bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground tabular-nums" title="Chance de fechar nesta etapa">
                {Math.round(PROBABILIDADE_ETAPA[etapa] * 100)}%
              </span>
            )}
            {!aberta && <span className="text-xs text-muted-foreground">últimos 30 dias</span>}
          </div>
          <p className="mt-1 text-xs text-muted-foreground tabular-nums">
            {formatarMoeda(valor)}
            {mensal > 0 && <span className="text-marca-suave"> + {formatarMoeda(mensal)}/mês</span>}
          </p>
        </header>

        <div className={cn("flex flex-col gap-2", compacta && "sm:grid sm:grid-cols-2 xl:grid-cols-3")}>
          {cards.map((o) => (
            <Card key={o.id} oportunidade={o} opcoes={opcoes} aoMover={(e) => mover(o.id, e)} />
          ))}
        </div>

        {cards.length === 0 && (
          <p className="px-1 py-5 text-center text-xs text-muted-foreground">
            {etapa === "ganho" ? "Solte aqui o que fechou 🎉" : etapa === "perdido" ? "Solte aqui o que não fechou" : "Arraste negócios para cá"}
          </p>
        )}

        {aberta && (
          <FormOportunidade
            clientes={opcoes.clientes}
            etapaInicial={etapa}
            gatilho={
              <Button variant="ghost" size="sm" className="mt-auto justify-start text-muted-foreground">
                <PlusIcon /> Adicionar
              </Button>
            }
          />
        )}
      </section>
    );
  }

  return (
    <>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">{ETAPAS_ABERTAS.map((e) => coluna(e))}</div>
      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        {coluna("ganho", true)}
        {coluna("perdido", true)}
      </div>

      <DialogoMotivo
        oportunidade={perdendo}
        aoFechar={() => setPerdendo(null)}
        aoConfirmar={(motivo) => {
          if (perdendo) mover(perdendo.id, "perdido", motivo);
          setPerdendo(null);
        }}
      />

      <FormVenda
        clientes={opcoes.clientes}
        servicos={opcoes.servicos}
        clienteIdInicial={ganha?.cliente.id}
        negociado={ganha ? { titulo: ganha.titulo, valor: ganha.valor, valorMensal: ganha.valorMensal } : undefined}
        aberto={ganha !== null}
        aoMudarAberto={(aberto) => !aberto && setGanha(null)}
      />
    </>
  );
}

function Card({
  oportunidade: o,
  opcoes,
  aoMover,
}: {
  oportunidade: OportunidadeListada;
  opcoes: OpcoesFunil;
  aoMover: (etapa: EtapaFunil) => void;
}) {
  const nomeCliente = o.cliente.empresa ?? o.cliente.nome;
  const whatsapp = o.cliente.whatsapp?.replace(/\D/g, "");

  return (
    <article
      draggable
      onDragStart={(e) => e.dataTransfer.setData("text/plain", o.id)}
      className={cn(
        "group cursor-grab rounded-lg border bg-card p-3 shadow-xs transition-colors hover:border-marca/40 active:cursor-grabbing",
        o.parada && "border-atencao/40",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm leading-snug font-medium">{o.titulo}</p>
          <Link href={`/clientes/${o.cliente.id}`} className="text-xs text-muted-foreground hover:underline">
            {nomeCliente}
          </Link>
        </div>
        <div className="-mt-1 -mr-1 flex shrink-0 opacity-60 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
          <FormOportunidade
            oportunidade={o}
            clientes={opcoes.clientes}
            gatilho={
              <Button variant="ghost" size="icon-xs" aria-label={`Editar ${o.titulo}`}>
                <PencilIcon />
              </Button>
            }
          />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-xs" aria-label="Mais ações">
                <MoreHorizontalIcon />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {whatsapp && (
                <>
                  <DropdownMenuItem asChild>
                    <a href={`https://wa.me/55${whatsapp}`} target="_blank" rel="noreferrer">
                      <MessageCircleIcon /> Chamar no WhatsApp
                    </a>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                </>
              )}
              <DropdownMenuLabel>Mover para</DropdownMenuLabel>
              {TODAS.filter((e) => e !== o.etapa).map((e) => (
                <DropdownMenuItem key={e} onSelect={() => aoMover(e)}>
                  {e === "ganho" && <TrophyIcon className="text-positivo" />}
                  {e === "perdido" && <ThumbsDownIcon />}
                  {ROTULO_ETAPA[e]}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {(o.valor > 0 || o.valorMensal > 0) && (
        <p className="mt-2 text-sm font-semibold tabular-nums">
          {o.valor > 0 && formatarMoeda(o.valor)}
          {o.valor > 0 && o.valorMensal > 0 && <span className="font-normal text-muted-foreground"> + </span>}
          {o.valorMensal > 0 && (
            <span className="text-marca-suave">
              {formatarMoeda(o.valorMensal)}
              <span className="text-xs font-normal">/mês</span>
            </span>
          )}
        </p>
      )}

      {/* Regra de ouro do funil: todo negócio aberto tem uma próxima ação marcada. */}
      {o.fechadaEm === null &&
        (o.proximoPasso ? (
          <p
            className={cn(
              "mt-2 flex items-center gap-1.5 truncate text-xs",
              o.proximoPasso.atrasado ? "font-medium text-destructive" : "text-muted-foreground",
            )}
            title={`Próximo passo: ${o.proximoPasso.titulo} (${formatarData(o.proximoPasso.vencimento)})`}
          >
            <ArrowRightIcon className="size-3 shrink-0" />
            <span className="truncate">{o.proximoPasso.titulo}</span>
            <span className="shrink-0 tabular-nums">· {formatarData(o.proximoPasso.vencimento).slice(0, 5)}</span>
          </p>
        ) : (
          <p className="mt-2 flex items-center gap-1.5 text-xs text-atencao">
            <CalendarXIcon className="size-3" /> Sem próximo passo
          </p>
        ))}

      {o.etapa === "perdido" && o.motivoPerda && (
        <p className="mt-2 text-xs text-muted-foreground">Motivo: {o.motivoPerda}</p>
      )}

      <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
        {o.origem && <span className="rounded bg-muted px-1.5 py-0.5">{o.origem}</span>}
        {o.previsaoFechamento && o.fechadaEm === null && (
          <span
            className={cn("flex items-center gap-1 tabular-nums", o.previsaoVencida && "font-medium text-atencao")}
            title={o.previsaoVencida ? "A previsão de fechamento já passou" : "Previsão de fechamento"}
          >
            <CalendarIcon className="size-3" />
            {formatarData(o.previsaoFechamento)}
          </span>
        )}
        {o.parada ? (
          <span className="ml-auto flex items-center gap-1 rounded bg-atencao/15 px-1.5 py-0.5 font-medium text-atencao tabular-nums">
            <AlarmClockIcon className="size-3" /> parado há {o.diasNaEtapa}d
          </span>
        ) : (
          o.fechadaEm === null && <span className="ml-auto tabular-nums">{o.diasNaEtapa === 0 ? "hoje" : `há ${o.diasNaEtapa}d`}</span>
        )}
      </div>
    </article>
  );
}

/** Pergunta por que o negócio foi perdido (opcional, mas é o que ensina). */
function DialogoMotivo({
  oportunidade,
  aoFechar,
  aoConfirmar,
}: {
  oportunidade: OportunidadeListada | null;
  aoFechar: () => void;
  aoConfirmar: (motivo: string) => void;
}) {
  const [motivo, setMotivo] = useState("");

  return (
    <Dialog
      open={oportunidade !== null}
      onOpenChange={(aberto) => {
        if (!aberto) {
          setMotivo("");
          aoFechar();
        }
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Por que não fechou?</DialogTitle>
          <DialogDescription>
            {oportunidade?.titulo}. Anotar o motivo mostra, com o tempo, onde você mais perde vendas.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-wrap gap-2">
          {MOTIVOS_PERDA.map((m) => (
            <Button
              key={m}
              type="button"
              size="sm"
              variant={motivo === m ? "default" : "outline"}
              onClick={() => setMotivo(m)}
            >
              {m}
            </Button>
          ))}
        </div>
        <Input
          value={MOTIVOS_PERDA.includes(motivo) ? "" : motivo}
          onChange={(e) => setMotivo(e.target.value)}
          placeholder="Ou escreva o motivo…"
          aria-label="Motivo da perda"
        />
        <DialogFooter>
          <Button
            variant="ghost"
            onClick={() => {
              aoConfirmar("");
              setMotivo("");
            }}
          >
            Pular
          </Button>
          <Button
            onClick={() => {
              aoConfirmar(motivo.trim());
              setMotivo("");
            }}
          >
            Marcar como perdido
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
