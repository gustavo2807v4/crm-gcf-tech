import { lerJSON, ok, query, rota } from "@/lib/api";
import { criarMensalidade, listarMensalidades } from "@/lib/data";
import { mensalidadeSchema } from "@/lib/validations";
import { filtroMensalidadesSchema } from "@/lib/validations/consultas";

/** GET /api/mensalidades?status=&clienteId= — inclui o próximo vencimento. */
export const GET = rota(async (request) => {
  return ok(await listarMensalidades(filtroMensalidadesSchema.parse(query(request))));
});

/** POST /api/mensalidades  { clienteId, descricao, valorMensal (centavos), diaVencimento, inicio } */
export const POST = rota(async (request) => {
  const dados = mensalidadeSchema.parse(await lerJSON(request));
  return ok(await criarMensalidade(dados), 201);
});
