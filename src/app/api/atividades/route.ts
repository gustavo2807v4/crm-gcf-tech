import { lerJSON, ok, query, rota } from "@/lib/api";
import { listarAtividades, registrarAtividade } from "@/lib/data";
import { atividadeSchema } from "@/lib/validations";
import { filtroAtividadesSchema } from "@/lib/validations/consultas";

/** GET /api/atividades?clienteId=&limite=50 — linha do tempo, mais recente primeiro. */
export const GET = rota(async (request) => {
  return ok(await listarAtividades(filtroAtividadesSchema.parse(query(request))));
});

/** POST /api/atividades  { clienteId, tipo, descricao, data?, proximoPasso?, proximoPassoData? } */
export const POST = rota(async (request) => {
  const dados = atividadeSchema.parse(await lerJSON(request));
  return ok(await registrarAtividade(dados), 201);
});
