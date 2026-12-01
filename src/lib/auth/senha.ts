/**
 * A senha nunca é guardada: guardamos um hash scrypt ("scrypt:sal:hash").
 * scrypt é lento de propósito, o que torna inviável testar milhões de senhas
 * mesmo que alguém copie o .env.
 *
 * O separador é ":" e não "$" porque o Next lê "$algo" no .env como variável
 * e trocaria por vazio — o hash chegaria quebrado.
 */
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const TAMANHO = 64;

export function gerarHashDeSenha(senha: string) {
  const sal = randomBytes(16).toString("hex");
  const hash = scryptSync(senha, sal, TAMANHO).toString("hex");
  return `scrypt:${sal}:${hash}`;
}

export function senhaConfere(senha: string, guardado: string | undefined) {
  const [algoritmo, sal, hash] = guardado?.split(":") ?? [];
  if (algoritmo !== "scrypt" || !sal || !hash) return false;

  const esperado = Buffer.from(hash, "hex");
  const calculado = scryptSync(senha, sal, TAMANHO);
  return esperado.length === calculado.length && timingSafeEqual(esperado, calculado);
}
