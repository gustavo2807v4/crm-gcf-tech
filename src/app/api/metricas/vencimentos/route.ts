import { ok, query, rota } from "@/lib/api";
import { proximosVencimentos } from "@/lib/data";
import { consultaVencimentosSchema } from "@/lib/validations/consultas";

/** GET /api/metricas/vencimentos?dias=30 */
export const GET = rota(async (request) => {
  const { dias } = consultaVencimentosSchema.parse(query(request));
  return ok(await proximosVencimentos(dias));
});
