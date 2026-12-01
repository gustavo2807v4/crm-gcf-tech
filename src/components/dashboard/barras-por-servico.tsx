import { formatarMoeda } from "@/lib/dinheiro";

type Item = { nome: string; mrr: number; contratos: number };

/**
 * "De onde vem o MRR": barras horizontais de uma cor só (a da marca), porque
 * o que importa é o tamanho de cada fatia, não a identidade. Barras em HTML
 * puro: leves, acessíveis, e o texto fica na cor do texto (não na da barra).
 */
export function BarrasPorServico({ itens }: { itens: Item[] }) {
  const total = itens.reduce((soma, i) => soma + i.mrr, 0);
  const maior = Math.max(...itens.map((i) => i.mrr), 1);

  if (itens.length === 0) {
    return <p className="py-8 text-center text-sm text-muted-foreground">Nenhuma mensalidade ativa ainda.</p>;
  }

  return (
    <ul className="grid gap-4">
      {itens.map((item) => {
        const parte = total ? Math.round((item.mrr / total) * 100) : 0;
        return (
          <li
            key={item.nome}
            className="group"
            title={`${item.nome}: ${formatarMoeda(item.mrr)}/mês · ${item.contratos} contrato(s) · ${parte}% do MRR`}
          >
            <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
              <span className="truncate">{item.nome}</span>
              <span className="shrink-0 tabular-nums">
                <span className="font-medium">{formatarMoeda(item.mrr)}</span>
                <span className="ml-1.5 text-xs text-muted-foreground">{parte}%</span>
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-marca transition-[filter] group-hover:brightness-125"
                style={{ width: `${Math.max((item.mrr / maior) * 100, 2)}%` }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
