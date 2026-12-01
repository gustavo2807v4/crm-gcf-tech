import { lerJSON, ok, rota } from "@/lib/api";
import { atualizarCliente, buscarCliente, excluirCliente } from "@/lib/data";
import { clienteSchema } from "@/lib/validations";

type Contexto = RouteContext<"/api/clientes/[id]">;

/** GET /api/clientes/:id — ficha completa (com projetos e mensalidades). */
export const GET = rota<Contexto>(async (_request, { params }) => {
  const { id } = await params;
  return ok(await buscarCliente(id));
});

/** PUT /api/clientes/:id — substitui os dados (envie o objeto completo). */
export const PUT = rota<Contexto>(async (request, { params }) => {
  const { id } = await params;
  const dados = clienteSchema.parse(await lerJSON(request));
  return ok(await atualizarCliente(id, dados));
});

export const DELETE = rota<Contexto>(async (_request, { params }) => {
  const { id } = await params;
  await excluirCliente(id);
  return ok({ id, excluido: true });
});
