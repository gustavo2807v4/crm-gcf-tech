import { ok, rota } from "@/lib/api";
import { desfazerPagamento, registrarPagamento } from "@/lib/data";

type Contexto = RouteContext<"/api/mensalidades/[id]/pagamento">;

/** POST /api/mensalidades/:id/pagamento — marca o mês atual como pago. */
export const POST = rota<Contexto>(async (_request, { params }) => {
  const { id } = await params;
  return ok(await registrarPagamento(id), 201);
});

/** DELETE /api/mensalidades/:id/pagamento — desfaz o pagamento do mês atual. */
export const DELETE = rota<Contexto>(async (_request, { params }) => {
  const { id } = await params;
  await desfazerPagamento(id);
  return ok({ id, desfeito: true });
});
