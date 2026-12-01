"use client";

import { Area, AreaChart, ResponsiveContainer } from "recharts";

/**
 * Mini-gráfico decorativo do card de MRR: só a forma da curva, sem eixos.
 * Os números exatos estão no gráfico grande logo abaixo (por isso aria-hidden).
 */
export function Sparkline({ valores }: { valores: number[] }) {
  const dados = valores.map((v, i) => ({ i, v }));
  return (
    <div className="h-12 w-full" aria-hidden>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={dados} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id="sparkline-mrr" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--marca)" stopOpacity={0.35} />
              <stop offset="100%" stopColor="var(--marca)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <Area
            type="monotone"
            dataKey="v"
            stroke="var(--marca)"
            strokeWidth={2}
            fill="url(#sparkline-mrr)"
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
