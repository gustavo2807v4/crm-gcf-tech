import { ok, query, rota } from "@/lib/api";
import { historicoMRR } from "@/lib/data";
import { consultaHistoricoSchema } from "@/lib/validations/consultas";

/** GET /api/metricas/historico-mrr?meses=12 */
export const GET = rota(async (request) => {
  const { meses } = consultaHistoricoSchema.parse(query(request));
  return ok(await historicoMRR(meses));
});
