import { ok, query, rota } from "@/lib/api";
import { calcularMRR } from "@/lib/data";
import { consultaMRRSchema } from "@/lib/validations/consultas";

/** GET /api/metricas/mrr?data=AAAA-MM-DD — MRR em centavos. */
export const GET = rota(async (request) => {
  const { data } = consultaMRRSchema.parse(query(request));
  return ok({ mrr: await calcularMRR(data) });
});
