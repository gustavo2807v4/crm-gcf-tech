import { ok, query, rota } from "@/lib/api";
import { faturamentoDoMes } from "@/lib/data";
import { consultaFaturamentoSchema } from "@/lib/validations/consultas";

/** GET /api/metricas/faturamento?mes=AAAA-MM — faturamento previsto do mês. */
export const GET = rota(async (request) => {
  const { mes } = consultaFaturamentoSchema.parse(query(request));
  return ok(await faturamentoDoMes(mes));
});
