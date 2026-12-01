import { Skeleton } from "@/components/ui/skeleton";

/**
 * Esqueleto exibido enquanto a página busca dados. Com Cache Components,
 * o Next manda isto na hora (estático) e "transmite" o conteúdo real depois.
 */
export function CarregandoTabela({ linhas = 6 }: { linhas?: number }) {
  return (
    <div aria-busy="true" aria-label="Carregando">
      <div className="mb-6 flex items-end justify-between">
        <div className="grid gap-2">
          <Skeleton className="h-7 w-40" />
          <Skeleton className="h-4 w-64" />
        </div>
        <Skeleton className="h-8 w-32" />
      </div>
      <Skeleton className="mb-4 h-8 w-full max-w-md" />
      <div className="grid gap-2 rounded-lg border p-3">
        {Array.from({ length: linhas }, (_, i) => (
          <Skeleton key={i} className="h-9 w-full" />
        ))}
      </div>
    </div>
  );
}
