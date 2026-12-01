import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { saudeRecorrente } from "@/lib/data";
import { formatarMoeda, formatarMoedaCompacta } from "@/lib/dinheiro";
import { cn } from "@/lib/utils";

type Saude = Awaited<ReturnType<typeof saudeRecorrente>>;

const porcento = (fracao: number) =>
  `${(fracao * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;

/**
 * Movimento do MRR mês a mês: o que entrou (contratos novos, à direita) e o
 * que saiu (cancelamentos, à esquerda), a partir de um eixo central. Cada
 * lado tem cor E posição E sinal (+/−), então não depende só da cor.
 */
export function SaudeRecorrente({ saude }: { saude: Saude }) {
  const maior = Math.max(...saude.porMes.flatMap((m) => [m.novo, m.cancelado]), 1);

  return (
    <Card className="mb-6">
      <CardHeader>
        <CardTitle>Saúde da receita recorrente</CardTitle>
        <CardDescription>O que entrou e o que saiu do MRR nos últimos 6 meses</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-6 lg:grid-cols-[1fr_16rem]">
        <ul className="grid gap-2.5" aria-label="Movimento do MRR por mês">
          {saude.porMes.map((m) => (
            <li
              key={m.mes}
              className="grid grid-cols-[3.5rem_1fr_1fr_5.5rem] items-center gap-2 text-xs"
              title={`${m.rotulo}: +${formatarMoeda(m.novo)} novo, −${formatarMoeda(m.cancelado)} cancelado, churn ${porcento(m.churn)}`}
            >
              <span className="text-muted-foreground">{m.rotulo}</span>
              {/* Lado esquerdo: cancelado (cresce da direita para a esquerda) */}
              <span className="flex h-5 items-center justify-end gap-1.5 border-r border-border pr-1">
                {m.cancelado > 0 && (
                  <>
                    <span className="text-destructive tabular-nums">−{formatarMoedaCompacta(m.cancelado)}</span>
                    <span className="h-3 rounded-l-sm bg-destructive/80" style={{ width: `${(m.cancelado / maior) * 60}%` }} />
                  </>
                )}
              </span>
              {/* Lado direito: novo */}
              <span className="flex h-5 items-center gap-1.5">
                {m.novo > 0 && (
                  <>
                    <span className="h-3 rounded-r-sm bg-positivo/80" style={{ width: `${(m.novo / maior) * 60}%` }} />
                    <span className="text-positivo tabular-nums">+{formatarMoedaCompacta(m.novo)}</span>
                  </>
                )}
              </span>
              <span className={cn("text-right font-medium tabular-nums", m.liquido < 0 && "text-destructive")}>
                {m.liquido >= 0 ? "+" : "−"}
                {formatarMoedaCompacta(Math.abs(m.liquido))}
              </span>
            </li>
          ))}
          <li className="grid grid-cols-[3.5rem_1fr_1fr_5.5rem] gap-2 text-[11px] text-muted-foreground">
            <span />
            <span className="text-right">cancelado</span>
            <span>novo</span>
            <span className="text-right">saldo</span>
          </li>
        </ul>

        <dl className="grid content-start gap-4 border-t pt-4 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
          <Indicador
            rotulo="Churn médio"
            valor={porcento(saude.churnMedio)}
            detalhe="do MRR perdido por mês (últimos 3 meses)"
          />
          <Indicador
            rotulo="LTV"
            valor={saude.ltv === null ? "—" : formatarMoeda(saude.ltv)}
            detalhe={saude.ltv === null ? "sem cancelamentos recentes" : "quanto um cliente rende enquanto fica"}
          />
          <Indicador
            rotulo="Vida média"
            valor={saude.vidaMediaMeses === null ? "—" : `${saude.vidaMediaMeses} meses`}
            detalhe="quanto tempo um cliente costuma ficar"
          />
        </dl>
      </CardContent>
    </Card>
  );
}

function Indicador({ rotulo, valor, detalhe }: { rotulo: string; valor: string; detalhe: string }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{rotulo}</dt>
      <dd className="mt-0.5 font-heading text-xl font-semibold tabular-nums">{valor}</dd>
      <dd className="text-xs text-muted-foreground">{detalhe}</dd>
    </div>
  );
}
