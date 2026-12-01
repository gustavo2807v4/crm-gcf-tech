"use client";

import {
  CalendarPlusIcon,
  type LucideIcon,
  MailIcon,
  MessageCircleIcon,
  PhoneIcon,
  SparklesIcon,
  StickyNoteIcon,
  Trash2Icon,
  UsersIcon,
} from "lucide-react";
import { useState } from "react";
import { excluirAtividadeAction, registrarAtividadeAction } from "@/app/(painel)/clientes/actions";
import { ConfirmarExclusao } from "@/components/confirmar-exclusao";
import { Campo, propsDoInput } from "@/components/form/campo";
import { useFormulario } from "@/components/form/use-formulario";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { TipoAtividade } from "@/generated/prisma/enums";
import type { AtividadeListada } from "@/lib/data";
import { formatarData, hoje, paraData, paraISO, somarDias } from "@/lib/datas";
import { ROTULO_TIPO_ATIVIDADE } from "@/lib/rotulos";
import { cn } from "@/lib/utils";

const ICONE: Record<TipoAtividade, LucideIcon> = {
  nota: StickyNoteIcon,
  ligacao: PhoneIcon,
  whatsapp: MessageCircleIcon,
  email: MailIcon,
  reuniao: UsersIcon,
  sistema: SparklesIcon,
};

/** Tipos que a pessoa registra (o "sistema" o próprio CRM anota). */
const TIPOS_HUMANOS: TipoAtividade[] = ["ligacao", "whatsapp", "reuniao", "email", "nota"];

const hora = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" });

export function LinhaDoTempo({
  clienteId,
  atividades,
  hojeISO,
}: {
  clienteId: string;
  atividades: AtividadeListada[];
  /** "AAAA-MM-DD" de hoje, vindo do servidor (evita diferença de fuso). */
  hojeISO: string;
}) {
  // Trocar a key recria o formulário vazio depois de salvar.
  const [versao, setVersao] = useState(0);

  // Agrupa por dia (no fuso de Brasília): "Hoje", "Ontem", "28/11/2026".
  const ontemISO = paraISO(somarDias(paraData(hojeISO), -1));
  const grupos = new Map<string, AtividadeListada[]>();
  for (const a of atividades) {
    const dia = paraISO(hoje(a.data));
    grupos.set(dia, [...(grupos.get(dia) ?? []), a]);
  }
  const rotuloDoDia = (dia: string) =>
    dia === hojeISO ? "Hoje" : dia === ontemISO ? "Ontem" : formatarData(paraData(dia));

  return (
    <div>
      <NovoRegistro key={versao} clienteId={clienteId} hojeISO={hojeISO} aoSalvar={() => setVersao((v) => v + 1)} />

      {atividades.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">
          Nenhum registro ainda. Anote a primeira conversa acima.
        </p>
      ) : (
        <div className="mt-6 grid gap-6">
          {[...grupos.entries()].map(([dia, itens]) => (
            <section key={dia}>
              <h3 className="mb-3 text-xs font-semibold tracking-wide text-muted-foreground uppercase">{rotuloDoDia(dia)}</h3>
              {/* A linha vertical liga os itens do dia, como numa timeline. */}
              <ol className="relative grid gap-4 before:absolute before:top-2 before:bottom-2 before:left-[15px] before:w-px before:bg-border">
                {itens.map((a) => (
                  <Item key={a.id} atividade={a} />
                ))}
              </ol>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function Item({ atividade: a }: { atividade: AtividadeListada }) {
  const Icone = ICONE[a.tipo];
  const sistema = a.tipo === "sistema";

  return (
    <li className="group relative flex gap-3">
      <span
        className={cn(
          "relative z-10 grid size-8 shrink-0 place-items-center rounded-full border",
          sistema ? "border-border bg-muted text-muted-foreground" : "border-marca/30 bg-marca/10 text-marca-suave",
        )}
      >
        <Icone className="size-3.5" />
      </span>
      <div className="min-w-0 flex-1 pt-1">
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className={cn(!sistema && "font-medium text-foreground")}>{ROTULO_TIPO_ATIVIDADE[a.tipo]}</span>
          <span className="tabular-nums">{hora.format(a.data)}</span>
        </p>
        <p className={cn("mt-0.5 text-sm whitespace-pre-line", sistema && "text-muted-foreground")}>{a.descricao}</p>
      </div>
      {!sistema && (
        <div className="shrink-0 transition-opacity focus-within:opacity-100 md:opacity-0 md:group-hover:opacity-100">
          <ConfirmarExclusao
            acao={excluirAtividadeAction.bind(null, a.id)}
            titulo="Excluir este registro?"
            descricao="Ele some da linha do tempo do cliente."
            gatilho={
              <Button variant="ghost" size="icon-xs" aria-label="Excluir registro">
                <Trash2Icon />
              </Button>
            }
          />
        </div>
      )}
    </li>
  );
}

function NovoRegistro({ clienteId, hojeISO, aoSalvar }: { clienteId: string; hojeISO: string; aoSalvar: () => void }) {
  const { onSubmit, enviando, erros } = useFormulario(registrarAtividadeAction, aoSalvar);
  const [tipo, setTipo] = useState<TipoAtividade>("ligacao");
  const [agendar, setAgendar] = useState(false);

  return (
    <form onSubmit={onSubmit} className="rounded-xl border bg-card p-3" noValidate>
      <input type="hidden" name="clienteId" value={clienteId} />
      <input type="hidden" name="tipo" value={tipo} />

      <div className="mb-2 flex flex-wrap gap-1.5" role="radiogroup" aria-label="Tipo de registro">
        {TIPOS_HUMANOS.map((t) => {
          const Icone = ICONE[t];
          return (
            <button
              key={t}
              type="button"
              role="radio"
              aria-checked={tipo === t}
              onClick={() => setTipo(t)}
              className={cn(
                "flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition-colors",
                tipo === t ? "border-marca bg-marca/15 text-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Icone className="size-3.5" /> {ROTULO_TIPO_ATIVIDADE[t]}
            </button>
          );
        })}
      </div>

      <Textarea
        {...propsDoInput("descricao", erros.descricao)}
        rows={2}
        placeholder={
          tipo === "ligacao"
            ? "Como foi a ligação? Ex.: gostou da proposta, vai falar com o sócio."
            : "O que aconteceu?"
        }
        className="resize-none"
      />
      {erros.descricao && <p className="mt-1 text-xs text-destructive">{erros.descricao}</p>}

      {agendar && (
        <div className="mt-3 grid gap-3 rounded-lg bg-muted/50 p-3 sm:grid-cols-[1fr_11rem]">
          <Campo nome="proximoPasso" rotulo="Próximo passo" erro={erros.proximoPasso}>
            <Input {...propsDoInput("proximoPasso", erros.proximoPasso)} placeholder="Ex.: Ligar para saber a decisão" autoFocus />
          </Campo>
          <Campo nome="proximoPassoData" rotulo="Quando" erro={erros.proximoPassoData}>
            <Input
              {...propsDoInput("proximoPassoData", erros.proximoPassoData)}
              type="date"
              defaultValue={paraISO(somarDias(paraData(hojeISO), 2))}
            />
          </Campo>
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <label htmlFor="data" className="text-xs text-muted-foreground">
            Dia
          </label>
          <Input {...propsDoInput("data", erros.data)} type="date" defaultValue={hojeISO} className="h-8 w-auto text-xs" />
          <Button type="button" variant={agendar ? "secondary" : "ghost"} size="sm" onClick={() => setAgendar((v) => !v)}>
            <CalendarPlusIcon /> {agendar ? "Sem próximo passo" : "Agendar próximo passo"}
          </Button>
        </div>
        <Button type="submit" size="sm" disabled={enviando}>
          {enviando ? "Salvando…" : "Registrar"}
        </Button>
      </div>
    </form>
  );
}
