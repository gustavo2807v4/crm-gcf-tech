import type { ReactNode } from "react";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

/** Rótulo + input + mensagem de erro, com acessibilidade ligada. */
export function Campo({
  nome,
  rotulo,
  erro,
  dica,
  className,
  children,
}: {
  nome: string;
  rotulo: string;
  erro?: string;
  dica?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("grid gap-1.5", className)} data-invalid={erro ? true : undefined}>
      <Label htmlFor={nome}>{rotulo}</Label>
      {children}
      {erro ? (
        <p id={`${nome}-erro`} className="text-xs text-destructive">
          {erro}
        </p>
      ) : (
        dica && <p className="text-xs text-muted-foreground">{dica}</p>
      )}
    </div>
  );
}

/** Props para ligar um input ao seu Campo (id, name, aria-invalid). */
export function propsDoInput(nome: string, erro?: string) {
  return {
    id: nome,
    name: nome,
    "aria-invalid": erro ? true : undefined,
    "aria-describedby": erro ? `${nome}-erro` : undefined,
  } as const;
}
