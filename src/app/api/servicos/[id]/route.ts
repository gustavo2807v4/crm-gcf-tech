import { lerJSON, ok, rota } from "@/lib/api";
import { atualizarServico, buscarServico, excluirServico } from "@/lib/data";
import { servicoSchema } from "@/lib/validations";

type Contexto = RouteContext<"/api/servicos/[id]">;

export const GET = rota<Contexto>(async (_request, { params }) => {
  const { id } = await params;
  return ok(await buscarServico(id));
});

export const PUT = rota<Contexto>(async (request, { params }) => {
  const { id } = await params;
  const dados = servicoSchema.parse(await lerJSON(request));
  return ok(await atualizarServico(id, dados));
});

export const DELETE = rota<Contexto>(async (_request, { params }) => {
  const { id } = await params;
  await excluirServico(id);
  return ok({ id, excluido: true });
});
