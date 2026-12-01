import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

/** Card de número-destaque no topo da Visão Geral. */
export function CardMetrica({
  titulo,
  valor,
  detalhe,
  icone: Icone,
  grafico,
  destaque = false,
}: {
  titulo: string;
  valor: ReactNode;
  detalhe?: ReactNode;
  icone: LucideIcon;
  /** Mini-gráfico opcional no rodapé do card. */
  grafico?: ReactNode;
  /** Card principal (MRR): borda e brilho na cor da marca. */
  destaque?: boolean;
}) {
  return (
    <Card
      className={cn(
        "relative gap-0 overflow-hidden py-0",
        destaque && "border-marca/40 bg-gradient-to-br from-marca/[0.12] via-card to-card",
      )}
    >
      {destaque && <div aria-hidden className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-marca to-transparent" />}
      <CardContent className="flex h-full flex-col px-5 pt-5 pb-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm text-muted-foreground">{titulo}</span>
          <span
            className={cn(
              "grid size-8 place-items-center rounded-lg",
              destaque ? "bg-marca text-white" : "bg-marca/10 text-marca-suave",
            )}
          >
            <Icone className="size-4" aria-hidden />
          </span>
        </div>
        <p className="mt-3 font-heading text-[1.7rem] leading-none font-semibold tracking-tight tabular-nums">{valor}</p>
        {detalhe && <div className="mt-2 text-xs text-muted-foreground">{detalhe}</div>}
        {grafico && <div className="-mx-5 mt-auto -mb-4 pt-3">{grafico}</div>}
      </CardContent>
    </Card>
  );
}
