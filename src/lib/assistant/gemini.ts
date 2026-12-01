import "server-only";
import { ErroDeNegocio } from "@/lib/data/erros";

/**
 * Conversa com a API do Gemini (Google) por HTTP puro, sem SDK: é só um
 * POST com JSON. Documentação: https://ai.google.dev/gemini-api/docs/function-calling
 *
 * Variáveis no .env:
 *   GEMINI_API_KEY  chave grátis em https://aistudio.google.com/apikey
 *   GEMINI_MODEL    opcional; o apelido "gemini-flash-latest" sempre aponta
 *                   para o Flash mais novo (os nomes mudam com frequência)
 *   GEMINI_BASE_URL opcional; só para testes com um servidor falso
 */

export type ParteGemini =
  | { text: string; thought?: boolean }
  | { functionCall: { name: string; args?: Record<string, unknown> }; thoughtSignature?: string }
  | { functionResponse: { name: string; response: Record<string, unknown> } }
  | Record<string, unknown>;

export type ConteudoGemini = { role: "user" | "model"; parts: ParteGemini[] };

export type DeclaracaoDeFuncao = {
  name: string;
  description: string;
  parameters?: Record<string, unknown>;
};

export function geminiConfigurado() {
  return Boolean(process.env.GEMINI_API_KEY);
}

export async function chamarGemini({
  sistema,
  conteudos,
  funcoes,
  modeloFixo,
}: {
  sistema: string;
  conteudos: ConteudoGemini[];
  funcoes: DeclaracaoDeFuncao[];
  /**
   * Continuar com o modelo que já respondeu nesta pergunta. A "assinatura do
   * raciocínio" que ele manda só vale para ele mesmo: trocar no meio quebra.
   */
  modeloFixo?: string;
}): Promise<{ conteudo: ConteudoGemini; modelo: string }> {
  // Cada modelo tem a própria cota no plano grátis: se o principal estiver
  // sobrecarregado ou sem cota, o reserva (mais leve) costuma estar livre.
  const modelos = modeloFixo
    ? [modeloFixo]
    : [
        process.env.GEMINI_MODEL || "gemini-flash-latest",
        process.env.GEMINI_MODEL_RESERVA || "gemini-flash-lite-latest",
      ];

  let ultimoErro: unknown;
  for (const modelo of modelos) {
    try {
      return { conteudo: await chamarModelo(modelo, { sistema, conteudos, funcoes }), modelo };
    } catch (erro) {
      ultimoErro = erro;
      // Só vale a pena tentar o reserva em sobrecarga (503) ou limite (429).
      if (!(erro instanceof ErroDeNegocio && (erro.status === 503 || erro.status === 429))) throw erro;
    }
  }
  throw ultimoErro;
}

async function chamarModelo(
  modelo: string,
  { sistema, conteudos, funcoes }: { sistema: string; conteudos: ConteudoGemini[]; funcoes: DeclaracaoDeFuncao[] },
): Promise<ConteudoGemini> {
  const chave = process.env.GEMINI_API_KEY;
  if (!chave) throw new ErroDeNegocio("Assistente sem chave: coloque GEMINI_API_KEY no .env.", 503);
  const base = process.env.GEMINI_BASE_URL || "https://generativelanguage.googleapis.com";

  const enviar = () =>
    fetch(`${base}/v1beta/models/${modelo}:generateContent`, {
      method: "POST",
      // A chave vai no header (não na URL), para não aparecer em logs.
      headers: { "content-type": "application/json", "x-goog-api-key": chave },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: sistema }] },
        contents: conteudos,
        tools: [{ functionDeclarations: funcoes }],
        generationConfig: { temperature: 0.2 }, // baixo: respostas de dados, não criativas
      }),
    });

  // 500/503 = o Google está sobrecarregado (comum no plano grátis). Tenta de
  // novo sozinho, esperando um pouco mais a cada vez, antes de desistir.
  let resposta = await enviar();
  for (let tentativa = 1; tentativa <= 2 && (resposta.status === 500 || resposta.status === 503); tentativa++) {
    await new Promise((esperar) => setTimeout(esperar, tentativa * 1000));
    resposta = await enviar();
  }

  if (!resposta.ok) {
    if (resposta.status === 429) {
      throw new ErroDeNegocio(
        "O limite grátis do Gemini acabou por agora. Espere um pouco (ou até amanhã) e tente de novo.",
        429,
      );
    }
    if (resposta.status === 400 || resposta.status === 403) {
      const detalhe = await resposta.text();
      if (detalhe.includes("API_KEY") || detalhe.includes("API key")) {
        throw new ErroDeNegocio("A chave do Gemini foi recusada. Confira o GEMINI_API_KEY no .env.", 502);
      }
      console.error("Gemini recusou o pedido:", detalhe.slice(0, 500));
    }
    if (resposta.status === 500 || resposta.status === 503) {
      throw new ErroDeNegocio("O Gemini está sobrecarregado agora (comum no plano grátis). Tente de novo em alguns segundos.", 503);
    }
    throw new ErroDeNegocio(`O Gemini respondeu com erro (${resposta.status}). Tente de novo.`, 502);
  }

  const dados = (await resposta.json()) as {
    candidates?: { content?: ConteudoGemini; finishReason?: string }[];
  };
  const conteudo = dados.candidates?.[0]?.content;
  if (!conteudo?.parts?.length) {
    throw new ErroDeNegocio("O Gemini não devolveu resposta. Tente reformular a pergunta.", 502);
  }
  return { role: "model", parts: conteudo.parts };
}

/**
 * O Gemini aceita só um pedaço do JSON Schema (o "Schema" da OpenAPI).
 * Esta função "traduz" o que o Zod gera: tira campos que ele recusa
 * ($schema, additionalProperties, default...) e põe o tipo em MAIÚSCULAS.
 */
export function paraSchemaGemini(schema: Record<string, unknown>): Record<string, unknown> | undefined {
  const no = simplificar(schema);
  // Ferramenta sem parâmetros: o Gemini não aceita um objeto vazio.
  if (no.type === "OBJECT" && Object.keys((no.properties as object) ?? {}).length === 0) return undefined;
  return no;
}

function simplificar(schema: Record<string, unknown>): Record<string, unknown> {
  // Opcional/anulável vira anyOf no JSON Schema: fica com a primeira opção que tem tipo.
  if (!schema.type && Array.isArray(schema.anyOf)) {
    const comTipo = (schema.anyOf as Record<string, unknown>[]).find((s) => s.type && s.type !== "null");
    if (comTipo) return simplificar({ ...comTipo, description: schema.description ?? comTipo.description });
  }
  const tipo = Array.isArray(schema.type) ? schema.type.find((t) => t !== "null") : schema.type;
  const saida: Record<string, unknown> = { type: String(tipo ?? "string").toUpperCase() };
  if (typeof schema.description === "string") saida.description = schema.description;
  if (Array.isArray(schema.enum)) saida.enum = schema.enum.map(String);
  if (saida.type === "OBJECT") {
    const propriedades = (schema.properties ?? {}) as Record<string, Record<string, unknown>>;
    saida.properties = Object.fromEntries(Object.entries(propriedades).map(([k, v]) => [k, simplificar(v)]));
    if (Array.isArray(schema.required) && schema.required.length) saida.required = schema.required;
  }
  if (saida.type === "ARRAY" && schema.items) saida.items = simplificar(schema.items as Record<string, unknown>);
  return saida;
}
