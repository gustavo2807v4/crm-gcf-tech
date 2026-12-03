"use client";

import { useState } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const NENHUM = "__nenhum__";

export type Opcao = { valor: string; rotulo: string };

/**
 * Select do shadcn que funciona dentro de <form>: o valor escolhido vai num
 * <input type="hidden">, que é o que o FormData enxerga.
 * `opcional` adiciona a opção "Nenhum" (enviada como texto vazio).
 */
export function SelectCampo({
  nome,
  opcoes,
  valorInicial,
  placeholder = "Selecione…",
  opcional,
  rotuloNenhum = "Nenhum",
  invalido,
  aoMudar,
}: {
  nome: string;
  opcoes: Opcao[];
  valorInicial?: string | null;
  placeholder?: string;
  opcional?: boolean;
  /** Texto da opção vazia (padrão "Nenhum"). */
  rotuloNenhum?: string;
  invalido?: boolean;
  aoMudar?: (valor: string) => void;
}) {
  const [valor, setValor] = useState(valorInicial ?? (opcional ? NENHUM : ""));

  return (
    <>
      <input type="hidden" name={nome} value={valor === NENHUM ? "" : valor} />
      <Select
        value={valor || undefined}
        onValueChange={(v) => {
          setValor(v);
          aoMudar?.(v === NENHUM ? "" : v);
        }}
      >
        <SelectTrigger id={nome} className="w-full" aria-invalid={invalido || undefined}>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {opcional && <SelectItem value={NENHUM}>{rotuloNenhum}</SelectItem>}
          {opcoes.map((o) => (
            <SelectItem key={o.valor} value={o.valor}>
              {o.rotulo}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </>
  );
}
