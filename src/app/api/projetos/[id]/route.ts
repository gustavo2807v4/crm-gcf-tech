import { lerJSON, ok, rota } from "@/lib/api";
import { alterarStatusProjeto, atualizarProjeto, buscarProjeto, excluirProjeto } from "@/lib/data";
import { projetoSchema } from "@/lib/validations";
import { statusProjetoSchema } from "@/lib/validations/consultas";

type Contexto = RouteContext<"/api/projetos/[id]">;

export const GET = rota<Contexto>(async (_request, { params }) => {
  const { id } = await params;
  return ok(await buscarProjeto(id));
});

export const PUT = rota<Contexto>(async (request, { params }) => {
  const { id } = await params;
  const dados = projetoSchema.parse(await lerJSON(request));
  return ok(await atualizarProjeto(id, dados));
});

/** PATCH /api/projetos/:id  { status } — só muda o status (como no kanban). */
export const PATCH = rota<Contexto>(async (request, { params }) => {
  const { id } = await params;
  const { status } = statusProjetoSchema.parse(await lerJSON(request));
  return ok(await alterarStatusProjeto(id, status));
});

export const DELETE = rota<Contexto>(async (_request, { params }) => {
  const { id } = await params;
  await excluirProjeto(id);
  return ok({ id, excluido: true });
});
