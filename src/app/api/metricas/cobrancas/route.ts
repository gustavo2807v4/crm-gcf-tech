import { ok, rota } from "@/lib/api";
import { resumoCobrancas } from "@/lib/data";

/** GET /api/metricas/cobrancas — mês atual: recebido, em atraso (e quais), a vencer. */
export const GET = rota(async () => ok(await resumoCobrancas()));
