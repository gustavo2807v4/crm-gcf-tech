import { cn } from "@/lib/utils";
import { TOM_STATUS, type Tom } from "@/lib/rotulos";

const ESTILO_TOM: Record<Tom, string> = {
  positivo: "bg-positivo/10 text-positivo ring-positivo/25",
  info: "bg-info/10 text-info ring-info/25",
  atencao: "bg-atencao/10 text-atencao ring-atencao/25",
  inativo: "bg-muted text-muted-foreground ring-border",
  neutro: "bg-muted text-foreground ring-border",
};

/**
 * Selo de status. A cor sempre vem acompanhada do texto (e de um ponto),
 * então a informação nunca depende só da cor.
 */
export function StatusBadge({
  status,
  rotulo,
  className,
}: {
  status: string;
  rotulo: string;
  className?: string;
}) {
  const tom = TOM_STATUS[status] ?? "neutro";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset",
        ESTILO_TOM[tom],
        className,
      )}
    >
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
      {rotulo}
    </span>
  );
}
