import { ok, rota } from "@/lib/api";
import { excluirAtividade } from "@/lib/data";

type Contexto = RouteContext<"/api/atividades/[id]">;

/** Registros automáticos (tipo "sistema") não podem ser excluídos. */
export const DELETE = rota<Contexto>(async (_request, { params }) => {
  const { id } = await params;
  await excluirAtividade(id);
  return ok({ id, excluido: true });
});
