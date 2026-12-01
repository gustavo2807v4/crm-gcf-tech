import { lerJSON, ok, query, rota } from "@/lib/api";
import { criarOportunidade, listarOportunidades } from "@/lib/data";
import { oportunidadeSchema } from "@/lib/validations";
import { filtroOportunidadesSchema } from "@/lib/validations/consultas";

/** GET /api/oportunidades?etapa=&clienteId=&busca=&apenasRecentes=true */
export const GET = rota(async (request) => {
  return ok(await listarOportunidades(filtroOportunidadesSchema.parse(query(request))));
});

/**
 * POST /api/oportunidades  { titulo, clienteId | novoClienteNome, etapa?, valor?, valorMensal? (centavos), ... }
 * Ex.: um formulário da landing page pode criar um lead direto no funil.
 */
export const POST = rota(async (request) => {
  const dados = oportunidadeSchema.parse(await lerJSON(request));
  return ok(await criarOportunidade(dados), 201);
});
