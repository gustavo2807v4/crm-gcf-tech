import { lerJSON, ok, rota } from "@/lib/api";
import { registrarVenda } from "@/lib/data";
import { vendaSchema } from "@/lib/validations";

/**
 * POST /api/vendas
 * { clienteId, inicio: "AAAA-MM-DD", diaVencimento: 10,
 *   itens: [{ servicoId, valor (centavos) }, ...] }
 * Serviços pontuais viram projetos; mensais viram mensalidades.
 */
export const POST = rota(async (request) => {
  const dados = vendaSchema.parse(await lerJSON(request));
  return ok(await registrarVenda(dados), 201);
});
