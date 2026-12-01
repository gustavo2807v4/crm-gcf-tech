import type { ResumoFunil } from "@/lib/data";
import { formatarMoeda, formatarMoedaCompacta } from "@/lib/dinheiro";
import { PROBABILIDADE_ETAPA, ROTULO_ETAPA } from "@/lib/rotulos";

/**
 * O funil "de lado": uma barra por etapa, com o tamanho proporcional à
 * quantidade de negócios. Uma cor só (a da marca): o que muda é o tamanho.
 */
export function ResumoFunilBarras({ resumo }: { resumo: ResumoFunil }) {
  const maior = Math.max(...resumo.porEtapa.map((e) => e.quantidade), 1);

  if (resumo.abertas === 0) {
    return <p className="py-8 text-center text-sm text-muted-foreground">Nenhum negócio em aberto.</p>;
  }

  return (
    <ul className="grid gap-3.5">
      {resumo.porEtapa.map((e) => (
        <li
          key={e.etapa}
          title={`${ROTULO_ETAPA[e.etapa]}: ${e.quantidade} negócio(s) · ${formatarMoeda(e.valor)} + ${formatarMoeda(e.valorMensal)}/mês · chance de ${Math.round(PROBABILIDADE_ETAPA[e.etapa] * 100)}%`}
        >
          <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate">
              {ROTULO_ETAPA[e.etapa]} <span className="text-muted-foreground tabular-nums">· {e.quantidade}</span>
            </span>
            {/* Compacto ("R$ 4,7 mil"): o valor exato aparece ao passar o mouse (title). */}
            <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
              {formatarMoedaCompacta(e.valor)}
              {e.valorMensal > 0 && <> + {formatarMoedaCompacta(e.valorMensal)}/mês</>}
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-marca"
              style={{ width: `${e.quantidade === 0 ? 0 : Math.max((e.quantidade / maior) * 100, 4)}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
