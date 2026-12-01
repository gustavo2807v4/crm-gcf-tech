"use client";

import { CheckIcon, Undo2Icon } from "lucide-react";
import { useTransition } from "react";
import { toast } from "sonner";
import { desfazerPagamentoAction, pagarMensalidadeAction } from "@/app/(painel)/mensalidades/actions";
import { Button } from "@/components/ui/button";
import type { MensalidadeListada } from "@/lib/data";
import { formatarData } from "@/lib/datas";
import { cn } from "@/lib/utils";

/**
 * Cobrança deste mês: selo (paga / atrasada / a vencer) + o botão que
 * muda a situação. "Desfazer" existe porque clique errado acontece.
 */
export function CobrancaDoMes({ mensalidade }: { mensalidade: MensalidadeListada }) {
  const [enviando, iniciar] = useTransition();
  const c = mensalidade.cobranca;
  if (!c) return <span className="text-xs text-muted-foreground">—</span>;

  function executar(acao: (id: string) => ReturnType<typeof pagarMensalidadeAction>) {
    iniciar(async () => {
      const resultado = await acao(mensalidade.id);
      if (resultado.ok) toast.success(resultado.mensagem);
      else toast.error(resultado.mensagem);
    });
  }

  if (c.situacao === "paga") {
    return (
      <span className="flex items-center gap-1">
        <span className="inline-flex items-center gap-1 rounded-full bg-positivo/10 px-2 py-0.5 text-xs font-medium text-positivo ring-1 ring-positivo/25 ring-inset">
          <CheckIcon className="size-3" /> Paga {"pagoEm" in c && formatarData(c.pagoEm).slice(0, 5)}
        </span>
        <Button
          variant="ghost"
          size="icon-xs"
          disabled={enviando}
          onClick={() => executar(desfazerPagamentoAction)}
          aria-label="Desfazer pagamento deste mês"
          title="Desfazer"
        >
          <Undo2Icon />
        </Button>
      </span>
    );
  }

  const atrasada = c.situacao === "atrasada";
  return (
    <span className="flex flex-wrap items-center gap-1.5">
      <span
        className={cn(
          "rounded-full px-2 py-0.5 text-xs font-medium tabular-nums ring-1 ring-inset",
          atrasada ? "bg-destructive/10 text-destructive ring-destructive/25" : "bg-muted text-muted-foreground ring-border",
        )}
      >
        {c.situacao === "atrasada"
          ? `Atrasada há ${c.diasDeAtraso}d${c.mesesEmAtraso > 1 ? ` · ${c.mesesEmAtraso} meses` : ""}`
          : `Vence ${formatarData(c.vencimento).slice(0, 5)}`}
      </span>
      <Button
        variant={atrasada ? "default" : "outline"}
        size="xs"
        disabled={enviando}
        onClick={() => executar(pagarMensalidadeAction)}
      >
        <CheckIcon /> {enviando ? "Salvando…" : atrasada ? "Registrar pagamento" : "Marcar paga"}
      </Button>
    </span>
  );
}
