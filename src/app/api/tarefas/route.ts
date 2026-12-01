import { lerJSON, ok, query, rota } from "@/lib/api";
import { criarTarefa, listarTarefas } from "@/lib/data";
import { tarefaSchema } from "@/lib/validations";
import { filtroTarefasSchema } from "@/lib/validations/consultas";

/** GET /api/tarefas?clienteId=&situacao=pendentes|concluidas|todas */
export const GET = rota(async (request) => {
  return ok(await listarTarefas(filtroTarefasSchema.parse(query(request))));
});

/** POST /api/tarefas  { titulo, vencimento: "AAAA-MM-DD", clienteId? } */
export const POST = rota(async (request) => {
  const dados = tarefaSchema.parse(await lerJSON(request));
  return ok(await criarTarefa(dados), 201);
});
