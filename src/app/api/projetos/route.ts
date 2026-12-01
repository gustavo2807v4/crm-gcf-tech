import { lerJSON, ok, query, rota } from "@/lib/api";
import { criarProjeto, listarProjetos } from "@/lib/data";
import { projetoSchema } from "@/lib/validations";
import { filtroProjetosSchema } from "@/lib/validations/consultas";

/** GET /api/projetos?status=&clienteId=&busca= */
export const GET = rota(async (request) => {
  return ok(await listarProjetos(filtroProjetosSchema.parse(query(request))));
});

/** POST /api/projetos  { titulo, clienteId, servicoId, valor (centavos), ... } */
export const POST = rota(async (request) => {
  const dados = projetoSchema.parse(await lerJSON(request));
  return ok(await criarProjeto(dados), 201);
});
