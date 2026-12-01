import { lerJSON, ok, rota } from "@/lib/api";
import { atualizarTarefa, concluirTarefa, excluirTarefa } from "@/lib/data";
import { concluirTarefaSchema, tarefaSchema } from "@/lib/validations";

type Contexto = RouteContext<"/api/tarefas/[id]">;

export const PUT = rota<Contexto>(async (request, { params }) => {
  const { id } = await params;
  const dados = tarefaSchema.parse(await lerJSON(request));
  return ok(await atualizarTarefa(id, dados));
});

/** PATCH /api/tarefas/:id  { concluida: true|false } */
export const PATCH = rota<Contexto>(async (request, { params }) => {
  const { id } = await params;
  const { concluida } = concluirTarefaSchema.parse(await lerJSON(request));
  return ok(await concluirTarefa(id, concluida));
});

export const DELETE = rota<Contexto>(async (_request, { params }) => {
  const { id } = await params;
  await excluirTarefa(id);
  return ok({ id, excluido: true });
});
