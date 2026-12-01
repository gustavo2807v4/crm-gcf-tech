import { lerJSON, ok, rota } from "@/lib/api";
import {
  alterarStatusMensalidade,
  atualizarMensalidade,
  buscarMensalidade,
  excluirMensalidade,
} from "@/lib/data";
import { mensalidadeSchema } from "@/lib/validations";
import { statusMensalidadeSchema } from "@/lib/validations/consultas";

type Contexto = RouteContext<"/api/mensalidades/[id]">;

export const GET = rota<Contexto>(async (_request, { params }) => {
  const { id } = await params;
  return ok(await buscarMensalidade(id));
});

export const PUT = rota<Contexto>(async (request, { params }) => {
  const { id } = await params;
  const dados = mensalidadeSchema.parse(await lerJSON(request));
  return ok(await atualizarMensalidade(id, dados));
});

/** PATCH /api/mensalidades/:id  { status: "ativa" | "cancelada" } */
export const PATCH = rota<Contexto>(async (request, { params }) => {
  const { id } = await params;
  const { status } = statusMensalidadeSchema.parse(await lerJSON(request));
  return ok(await alterarStatusMensalidade(id, status));
});

export const DELETE = rota<Contexto>(async (_request, { params }) => {
  const { id } = await params;
  await excluirMensalidade(id);
  return ok({ id, excluido: true });
});
