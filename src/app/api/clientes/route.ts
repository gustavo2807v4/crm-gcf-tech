import { lerJSON, ok, query, rota } from "@/lib/api";
import { criarCliente, listarClientes } from "@/lib/data";
import { clienteSchema } from "@/lib/validations";
import { filtroClientesSchema } from "@/lib/validations/consultas";

/** GET /api/clientes?busca=&status= */
export const GET = rota(async (request) => {
  const filtro = filtroClientesSchema.parse(query(request));
  return ok(await listarClientes(filtro));
});

/** POST /api/clientes  { nome, empresa?, status?, ... } */
export const POST = rota(async (request) => {
  const dados = clienteSchema.parse(await lerJSON(request));
  return ok(await criarCliente(dados), 201);
});
