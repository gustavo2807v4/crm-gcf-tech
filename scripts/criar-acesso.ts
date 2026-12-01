/**
 * npm run criar-acesso — define (ou troca) o e-mail e a senha do painel.
 *
 * Grava no .env: PAINEL_EMAIL, PAINEL_NOME, PAINEL_SENHA_HASH (nunca a senha)
 * e um SESSAO_SEGREDO novo. Trocar o segredo desloga todos os navegadores,
 * o que é bom quando você troca a senha.
 *
 * Para automação/testes dá para passar por variáveis de ambiente, sem
 * perguntas: CRM_EMAIL, CRM_NOME e CRM_SENHA.
 */
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { gerarHashDeSenha } from "../src/lib/auth/senha";

const ARQUIVO = ".env";
const SENHA_MINIMA = 8;

async function main() {
  const email = process.env.CRM_EMAIL ?? (await perguntar("E-mail de acesso: "));
  const nome = process.env.CRM_NOME ?? (await perguntar("Seu nome (aparece no painel): "));
  let senha = process.env.CRM_SENHA;
  if (!senha) {
    senha = await perguntar(`Senha (mín. ${SENHA_MINIMA} caracteres): `, true);
    const confirmacao = await perguntar("Repita a senha: ", true);
    if (senha !== confirmacao) falhar("As senhas não são iguais.");
  }

  if (!/^\S+@\S+\.\S+$/.test(email.trim())) falhar("E-mail inválido.");
  if (senha.length < SENHA_MINIMA) falhar(`A senha precisa ter pelo menos ${SENHA_MINIMA} caracteres.`);

  gravarNoEnv({
    PAINEL_EMAIL: email.trim().toLowerCase(),
    PAINEL_NOME: nome.trim() || "Administrador",
    PAINEL_SENHA_HASH: gerarHashDeSenha(senha),
    SESSAO_SEGREDO: randomBytes(32).toString("base64url"),
  });
  console.log("\n✔ Acesso salvo no .env. Se o painel estiver aberto, recarregue a página e entre.");
}

/** Troca as linhas CHAVE="..." que já existem e acrescenta as que faltam. */
function gravarNoEnv(valores: Record<string, string>) {
  const linhas = existsSync(ARQUIVO) ? readFileSync(ARQUIVO, "utf8").split(/\r?\n/) : [];
  const faltando = new Map(Object.entries(valores));

  const atualizadas = linhas.map((linha) => {
    const chave = linha.match(/^\s*([A-Z_]+)\s*=/)?.[1];
    if (!chave || !faltando.has(chave)) return linha;
    const nova = `${chave}="${faltando.get(chave)}"`;
    faltando.delete(chave);
    return nova;
  });
  if (faltando.size > 0) {
    if (atualizadas.at(-1) === "") atualizadas.pop();
    atualizadas.push("", "# Acesso ao painel (gerado por npm run criar-acesso)");
    for (const [chave, valor] of faltando) atualizadas.push(`${chave}="${valor}"`);
  }
  writeFileSync(ARQUIVO, atualizadas.join("\n").trimEnd() + "\n");
}

/** Pergunta no terminal. Com `esconder`, mostra * no lugar do que é digitado. */
function perguntar(texto: string, esconder = false): Promise<string> {
  const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  if (esconder) {
    // Truque comum do readline: reescreve a saída para não ecoar a senha.
    const original = (rl as unknown as { _writeToOutput: (s: string) => void })._writeToOutput.bind(rl);
    (rl as unknown as { _writeToOutput: (s: string) => void })._writeToOutput = (s) =>
      original(s.startsWith(texto) ? texto + "*".repeat(s.length - texto.length) : s.replace(/[^\r\n]/g, "*"));
  }
  return new Promise((resolver) =>
    rl.question(texto, (resposta) => {
      rl.close();
      resolver(resposta);
    }),
  );
}

function falhar(mensagem: string): never {
  console.error(`✖ ${mensagem}`);
  process.exit(1);
}

main();
