"use client";

import { SearchIcon, XIcon } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

const TODOS = "__todos__";

export type FiltroSelect = {
  /** Nome do parâmetro na URL (?status=ativo). */
  parametro: string;
  rotulo: string;
  valor?: string;
  opcoes: { valor: string; rotulo: string }[];
};

/**
 * Barra de filtros. Os valores moram na URL (?busca=...&status=...): a
 * página (Server Component) lê os searchParams e já consulta filtrado.
 * Os valores atuais vêm por props, então não precisamos de useSearchParams.
 */
export function Filtros({
  busca,
  placeholderBusca = "Buscar…",
  selects = [],
}: {
  /** undefined = sem campo de busca. */
  busca?: { valor?: string };
  placeholderBusca?: string;
  selects?: FiltroSelect[];
}) {
  const router = useRouter();
  const caminho = usePathname();
  const [carregando, iniciar] = useTransition();
  const [texto, setTexto] = useState(busca?.valor ?? "");

  const atuais: Record<string, string | undefined> = { busca: busca?.valor };
  for (const s of selects) atuais[s.parametro] = s.valor;

  function aplicar(mudancas: Record<string, string | undefined>) {
    // Parte da URL atual: parâmetros que não são filtros (ex.: ?visao=kanban) continuam lá.
    const params = new URLSearchParams(window.location.search);
    for (const [chave, valor] of Object.entries({ ...atuais, ...mudancas })) {
      if (valor) params.set(chave, valor);
      else params.delete(chave);
    }
    const query = params.toString();
    iniciar(() => router.replace(query ? `${caminho}?${query}` : caminho, { scroll: false }));
  }

  // Busca com "debounce": espera 300ms depois da última tecla. Só age se o
  // texto for diferente do que já está na URL (assim, abrir a página não
  // dispara nada — nem quando o React roda o efeito duas vezes no modo dev).
  const buscaAtual = busca?.valor ?? "";
  useEffect(() => {
    if (texto.trim() === buscaAtual) return;
    const timer = setTimeout(() => aplicar({ busca: texto.trim() || undefined }), 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [texto, buscaAtual]);

  const temFiltro = Object.values(atuais).some(Boolean);

  return (
    <div
      className={cn(
        "mb-4 flex flex-col gap-2 transition-opacity sm:flex-row sm:items-center",
        carregando && "opacity-70",
      )}
    >
      {busca && (
        <div className="relative sm:w-72">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder={placeholderBusca}
            aria-label={placeholderBusca}
            className="pl-8"
          />
        </div>
      )}
      {selects.map((s) => (
        <Select
          key={s.parametro}
          value={s.valor ?? TODOS}
          onValueChange={(v) => aplicar({ [s.parametro]: v === TODOS ? undefined : v })}
        >
          <SelectTrigger className="w-full sm:w-48" aria-label={s.rotulo}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={TODOS}>{s.rotulo}: todos</SelectItem>
            {s.opcoes.map((o) => (
              <SelectItem key={o.valor} value={o.valor}>
                {o.rotulo}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ))}
      {temFiltro && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setTexto("");
            // Apaga só os filtros; o resto da URL (ex.: ?visao=kanban) fica.
            aplicar(Object.fromEntries(Object.keys(atuais).map((chave) => [chave, undefined])));
          }}
        >
          <XIcon /> Limpar
        </Button>
      )}
    </div>
  );
}
