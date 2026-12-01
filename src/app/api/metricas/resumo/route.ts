import { ok, rota } from "@/lib/api";
import { resumoGeral } from "@/lib/data";

/** GET /api/metricas/resumo — tudo o que a Visão Geral mostra. */
export const GET = rota(async () => ok(await resumoGeral()));
