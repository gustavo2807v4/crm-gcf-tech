"use client";

import { PencilIcon } from "lucide-react";
import { useOptimistic, useState, useTransition } from "react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import type { EstadoAcao } from "@/lib/estado-acao";
import { centavosParaInput, formatarMoeda, paraCentavos } from "@/lib/dinheiro";

type Props = {
  /** Valor atual, em centavos. */
  valor: number;
  /** Server Action que recebe o texto digitado ("1.500,00"). Já vem com o id via .bind(). */
  acao: (texto: string) => Promise<EstadoAcao>;
  /** Usado no aria-label e no toast. Ex.: "Implantação de CRM". */
  rotulo: string;
  mensal?: boolean;
};

/**
 * Valor em dinheiro clicável: vira um campo de texto. Enter ou clicar fora salva; Esc cancela.
 * useOptimistic mostra o valor novo na hora, antes do servidor responder —
 * se o servidor recusar, o valor antigo volta sozinho.
 * Usado no preço dos serviços e no valor das mensalidades.
 */
export function ValorEditavel({ valor, acao, rotulo, mensal = false }: Props) {
  const [editando, setEditando] = useState(false);
  const [texto, setTexto] = useState("");
  const [valorExibido, setValorOtimista] = useOptimistic(valor);
  const [, startTransition] = useTransition();
  const sufixo = mensal ? "/mês" : "";

  function abrir() {
    setTexto(centavosParaInput(valor));
    setEditando(true);
  }

  function salvar() {
    setEditando(false);
    const centavos = paraCentavos(texto);
    if (centavos === null || centavos < 0) {
      toast.error("Valor inválido. Use o formato 1.500,00");
      return;
    }
    if (centavos === valor) return; // nada mudou

    startTransition(async () => {
      setValorOtimista(centavos);
      const resultado = await acao(texto);
      if (resultado.ok) toast.success(`${rotulo}: ${formatarMoeda(centavos)}${sufixo}`);
      else toast.error(Object.values(resultado.erros ?? {})[0] ?? resultado.mensagem);
    });
  }

  if (editando) {
    return (
      <span className="inline-flex items-center justify-end gap-1.5">
        <span className="text-xs text-muted-foreground">R$</span>
        <Input
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          onBlur={salvar}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur(); // o onBlur salva
            if (e.key === "Escape") setEditando(false);
          }}
          onFocus={(e) => e.currentTarget.select()}
          autoFocus
          inputMode="decimal"
          aria-label={`Valor de ${rotulo}`}
          className="h-7 w-28 text-right tabular-nums"
        />
        {mensal && <span className="text-xs text-muted-foreground">/mês</span>}
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={abrir}
      title="Clique para alterar o valor"
      className="group inline-flex items-center gap-1.5 rounded px-1.5 py-0.5 tabular-nums hover:bg-muted"
    >
      <PencilIcon className="size-3 text-muted-foreground opacity-40 group-hover:opacity-100" />
      {formatarMoeda(valorExibido)}
      {mensal && <span className="text-muted-foreground">/mês</span>}
    </button>
  );
}
