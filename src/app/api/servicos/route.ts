import { lerJSON, ok, query, rota } from "@/lib/api";
import { criarServico, listarServicos } from "@/lib/data";
import { servicoSchema } from "@/lib/validations";
import { filtroServicosSchema } from "@/lib/validations/consultas";

/** GET /api/servicos?tipo=pontual|mensal */
export const GET = rota(async (request) => {
  return ok(await listarServicos(filtroServicosSchema.parse(query(request))));
});

/** POST /api/servicos  { nome, tipo, precoPadrao (centavos), descricao? } */
export const POST = rota(async (request) => {
  const dados = servicoSchema.parse(await lerJSON(request));
  return ok(await criarServico(dados), 201);
});
