import { ok, rota } from "@/lib/api";
import { resumoFunil } from "@/lib/data";

/** GET /api/metricas/funil — pipeline, previsão ponderada, conversão e motivos de perda. */
export const GET = rota(async () => ok(await resumoFunil()));
