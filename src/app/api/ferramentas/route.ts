import { lerJSON, ok, rota } from "@/lib/api";
import { definicoesDasFerramentas, executarFerramenta } from "@/lib/assistant/ferramentas";
import { z } from "zod";

/**
 * GET /api/ferramentas — catálogo das ferramentas (nome, descrição e JSON
 * Schema dos parâmetros). Útil para conectar um assistente externo ou um
 * servidor MCP sem duplicar a documentação.
 */
export const GET = rota(async () => ok(definicoesDasFerramentas()));

/**
 * POST /api/ferramentas  { "nome": "listar_clientes", "args": { "status": "ativo" } }
 * Executa uma ferramenta. É exatamente o que o assistente fará no loop de
 * tool use — dá para testar cada ferramenta "na mão" antes de plugar a IA.
 */
export const POST = rota(async (request) => {
  const { nome, args } = z
    .object({ nome: z.string(), args: z.unknown().optional() })
    .parse(await lerJSON(request));
  return ok(await executarFerramenta(nome, args));
});
