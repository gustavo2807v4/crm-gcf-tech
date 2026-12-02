/**
 * npm run vercel-env — copia as configurações do .env para a Vercel (produção).
 *
 * Os valores vão direto do .env para a Vercel, sem aparecer na tela, e ficam
 * guardados como "Sensitive" (nem no painel da Vercel dá para lê-los de volta).
 * Pode rodar de novo sempre que mudar algo no .env: ele sobrescreve.
 *
 * No PC o DATABASE_URL aponta para o arquivo; online ele vira o TURSO_DATABASE_URL.
 */
import "dotenv/config";
import { spawnSync } from "node:child_process";

const env = process.env;
const variaveis: Record<string, string | undefined> = {
  DATABASE_URL: env.TURSO_DATABASE_URL,
  TURSO_AUTH_TOKEN: env.TURSO_AUTH_TOKEN,
  PAINEL_EMAIL: env.PAINEL_EMAIL,
  PAINEL_NOME: env.PAINEL_NOME,
  PAINEL_SENHA_HASH: env.PAINEL_SENHA_HASH,
  SESSAO_SEGREDO: env.SESSAO_SEGREDO,
  API_KEY: env.API_KEY,
  GEMINI_API_KEY: env.GEMINI_API_KEY,
  GEMINI_MODEL: env.GEMINI_MODEL,
  GEMINI_MODEL_RESERVA: env.GEMINI_MODEL_RESERVA,
  PAGAMENTOS_DESDE: env.PAGAMENTOS_DESDE,
};

const obrigatorias = ["DATABASE_URL", "TURSO_AUTH_TOKEN", "PAINEL_EMAIL", "PAINEL_SENHA_HASH", "SESSAO_SEGREDO"];
const faltando = obrigatorias.filter((nome) => !variaveis[nome]);
if (faltando.length) {
  const nomes = faltando.map((n) => (n === "DATABASE_URL" ? "TURSO_DATABASE_URL" : n));
  console.error(`✖ Faltam no .env: ${nomes.join(", ")}`);
  process.exit(1);
}

let erros = 0;
for (const [nome, valor] of Object.entries(variaveis)) {
  if (!valor) continue;
  // O valor entra pela entrada padrão (stdin): não aparece na lista de processos nem no histórico.
  // `nome` vem da lista fixa acima, então montar o comando em texto é seguro.
  const r = spawnSync(`npx vercel env add ${nome} production --force --sensitive`, {
    input: valor,
    encoding: "utf8",
    shell: true,
  });
  if (r.status === 0) console.log(`✔ ${nome}`);
  else {
    erros++;
    console.error(`✖ ${nome}: ${(r.stderr || r.stdout).trim().split("\n").pop()}`);
  }
}
if (erros) process.exit(1);
console.log("\nPronto. Elas valem a partir do próximo deploy.");
