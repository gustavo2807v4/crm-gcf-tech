import "server-only";
import { z } from "zod";
import { formatarData, hoje } from "@/lib/datas";
import { definicoesDasFerramentas, executarFerramenta } from "./ferramentas";
import { type ConteudoGemini, type ParteGemini, chamarGemini, paraSchemaGemini } from "./gemini";

/** Quantas voltas "pede ferramenta → executa → devolve" no máximo (evita loop infinito). */
const MAX_VOLTAS = 6;

export const historicoSchema = z
  .array(
    z.object({
      papel: z.enum(["usuario", "assistente"]),
      texto: z.string().trim().min(1).max(4000),
    }),
  )
  .min(1, "Envie uma pergunta")
  .max(30, "Conversa longa demais: comece uma nova");
export type Mensagem = z.infer<typeof historicoSchema>[number];

function instrucoes() {
  return `Você é o assistente do CRM da GCF Tech, uma agência de sites, sistemas, IA e automação.
Hoje é ${formatarData(hoje())}. Responda sempre em português do Brasil, de forma direta e curta.

Regras:
- Use as ferramentas para consultar os dados. NUNCA invente números, nomes ou datas.
- Valores em dinheiro já chegam prontos em reais (ex.: "R$ 8.040,00"). Copie exatamente como vierem: NÃO converta nem recalcule.
- Para totais, use os que as ferramentas já trazem (resumo_geral, resumo_cobrancas, resumo_funil, saude_recorrente). Evite somar por conta própria.
- Datas vêm em ISO; mostre como dd/mm/aaaa.
- Você só CONSULTA. Se pedirem para criar, alterar ou excluir algo, explique onde fazer no painel.
- Se a ferramenta não trouxer o dado, diga que não encontrou.
- Pode usar markdown simples: **negrito** e listas com "-". Sem tabelas grandes.
- Quando fizer sentido, termine com UMA sugestão prática (ex.: "Vale cobrar a Lumière hoje").`;
}

/** "Esta parte da resposta é um pedido para rodar uma ferramenta?" */
function ehPedidoDeFerramenta(
  parte: ParteGemini,
): parte is { functionCall: { name: string; args?: Record<string, unknown> } } {
  const chamada = (parte as { functionCall?: { name?: unknown } }).functionCall;
  return typeof chamada?.name === "string";
}

export type RespostaDoAssistente = {
  texto: string;
  /** Quais consultas foram feitas, para mostrar na tela ("consultou: cobranças"). */
  ferramentas: string[];
};

/**
 * O ciclo do "tool use" (uso de ferramentas):
 *  1. manda a conversa + a lista de ferramentas para o modelo;
 *  2. se ele pedir ferramentas, o CRM executa e devolve os resultados;
 *  3. repete até ele responder só com texto.
 * O modelo nunca acessa o banco: ele só PEDE, e o nosso código decide e executa.
 */
export async function conversar(historico: Mensagem[]): Promise<RespostaDoAssistente> {
  const funcoes = definicoesDasFerramentas().map((f) => ({
    name: f.name,
    description: f.description,
    parameters: paraSchemaGemini(f.input_schema as Record<string, unknown>),
  }));

  const conteudos: ConteudoGemini[] = historico.map((m) => ({
    role: m.papel === "usuario" ? "user" : "model",
    parts: [{ text: m.texto }],
  }));
  const usadas: string[] = [];
  // O primeiro modelo que responder fica até o fim desta pergunta.
  let modelo: string | undefined;

  for (let volta = 0; volta < MAX_VOLTAS; volta++) {
    const chamada = await chamarGemini({ sistema: instrucoes(), conteudos, funcoes, modeloFixo: modelo });
    modelo = chamada.modelo;
    const resposta = chamada.conteudo;
    // Devolve a resposta inteira (inclusive campos internos, como a "assinatura
    // do raciocínio" dos modelos novos): o Gemini exige isso na volta seguinte.
    conteudos.push(resposta);

    const pedidos = resposta.parts.flatMap((p) => (ehPedidoDeFerramenta(p) ? [p.functionCall] : []));
    if (pedidos.length === 0) {
      const texto = resposta.parts
        .flatMap((p) => ("text" in p && typeof p.text === "string" && !p.thought ? [p.text] : []))
        .join("")
        .trim();
      return { texto: texto || "Não consegui formular uma resposta. Tente perguntar de outro jeito.", ferramentas: usadas };
    }

    const resultados = await Promise.all(
      pedidos.map(async (pedido) => {
        usadas.push(pedido.name);
        try {
          const resultado = await executarFerramenta(pedido.name, pedido.args ?? {});
          return { functionResponse: { name: pedido.name, response: { resultado } } };
        } catch (erro) {
          // Devolve o erro ao modelo: ele costuma corrigir os parâmetros e tentar de novo.
          const mensagem = erro instanceof Error ? erro.message : "erro desconhecido";
          return { functionResponse: { name: pedido.name, response: { erro: mensagem } } };
        }
      }),
    );
    conteudos.push({ role: "user", parts: resultados });
  }

  return {
    texto: "Precisei de consultas demais para essa pergunta. Tente algo mais específico.",
    ferramentas: usadas,
  };
}
