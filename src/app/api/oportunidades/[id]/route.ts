import { lerJSON, ok, rota } from "@/lib/api";
import {
  atualizarOportunidade,
  buscarOportunidade,
  excluirOportunidade,
  moverOportunidade,
} from "@/lib/data";
import { moverOportunidadeSchema, oportunidadeSchema } from "@/lib/validations";

type Contexto = RouteContext<"/api/oportunidades/[id]">;

export const GET = rota<Contexto>(async (_request, { params }) => {
  const { id } = await params;
  return ok(await buscarOportunidade(id));
});

export const PUT = rota<Contexto>(async (request, { params }) => {
  const { id } = await params;
  const dados = oportunidadeSchema.parse(await lerJSON(request));
  return ok(await atualizarOportunidade(id, dados));
});

/** PATCH /api/oportunidades/:id  { etapa, motivoPerda? } — só muda a etapa (como no kanban). */
export const PATCH = rota<Contexto>(async (request, { params }) => {
  const { id } = await params;
  const { etapa, motivoPerda } = moverOportunidadeSchema.parse(await lerJSON(request));
  return ok(await moverOportunidade(id, etapa, motivoPerda));
});

export const DELETE = rota<Contexto>(async (_request, { params }) => {
  const { id } = await params;
  await excluirOportunidade(id);
  return ok({ id, excluido: true });
});
