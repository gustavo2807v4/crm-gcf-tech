import { ok, rota } from "@/lib/api";
import { saudeRecorrente } from "@/lib/data";

/** GET /api/metricas/saude — MRR novo × cancelado por mês, churn, LTV e vida média. */
export const GET = rota(async () => ok(await saudeRecorrente()));
