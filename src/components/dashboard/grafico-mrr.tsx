"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  type TooltipContentProps,
  XAxis,
  YAxis,
} from "recharts";
import { formatarMoeda, formatarMoedaCompacta } from "@/lib/dinheiro";

type Ponto = { mes: string; rotulo: string; mrr: number };

/**
 * Evolução do MRR. Série única: uma cor (a da marca), linha de 2px, área
 * suave, grade discreta e tooltip com crosshair ao passar o mouse.
 * As cores vêm de variáveis CSS, então o modo escuro troca sozinho.
 */
export function GraficoMRR({ dados }: { dados: Ponto[] }) {
  return (
    <div className="h-72 w-full" role="img" aria-label="Gráfico da evolução do MRR nos últimos meses">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={dados} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id="preenchimento-mrr" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--marca)" stopOpacity={0.22} />
              <stop offset="100%" stopColor="var(--marca)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis
            dataKey="rotulo"
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
            interval="preserveStartEnd"
            minTickGap={16}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={72}
            tickFormatter={formatarMoedaCompacta}
            tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
          />
          <Tooltip
            content={Dica}
            cursor={{ stroke: "var(--muted-foreground)", strokeWidth: 1, strokeDasharray: "3 3" }}
          />
          <Area
            type="monotone"
            dataKey="mrr"
            stroke="var(--marca)"
            strokeWidth={2}
            fill="url(#preenchimento-mrr)"
            activeDot={{ r: 4, strokeWidth: 2, stroke: "var(--card)", fill: "var(--marca)" }}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

function Dica({ active, payload }: TooltipContentProps) {
  if (!active || !payload?.length) return null;
  const ponto = payload[0].payload as Ponto;
  return (
    <div className="rounded-md border bg-popover px-3 py-2 text-xs shadow-md">
      <p className="text-muted-foreground">{ponto.rotulo}</p>
      <p className="mt-0.5 font-semibold text-foreground tabular-nums">{formatarMoeda(ponto.mrr)}</p>
    </div>
  );
}
