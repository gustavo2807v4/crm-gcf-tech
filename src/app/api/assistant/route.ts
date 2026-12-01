import { z } from "zod";
import { lerJSON, ok, rota } from "@/lib/api";
import { conversar, historicoSchema } from "@/lib/assistant/agente";

/**
 * POST /api/assistant
 *   { "pergunta": "Quem está com mensalidade atrasada?" }
 *   ou a conversa inteira: { "mensagens": [{ "papel": "usuario", "texto": "..." }, ...] }
 *
 * Responde { dados: { texto, ferramentas } }. O "cérebro" fica em
 * src/lib/assistant/agente.ts (o mesmo que a tela /assistente usa).
 * Exige x-api-key, como todas as rotas da API.
 */
const corpoSchema = z.union([
  z.object({ pergunta: z.string().trim().min(1, "Envie uma pergunta").max(4000) }),
  z.object({ mensagens: historicoSchema }),
]);

export const POST = rota(async (request) => {
  const corpo = corpoSchema.parse(await lerJSON(request));
  const historico = "pergunta" in corpo ? [{ papel: "usuario" as const, texto: corpo.pergunta }] : corpo.mensagens;
  return ok(await conversar(historico));
});
