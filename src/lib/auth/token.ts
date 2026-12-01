/**
 * Token da sessão: "<expira-em-ms>.<assinatura>". A assinatura é um HMAC do
 * prazo com o SESSAO_SEGREDO do .env — quem não sabe o segredo não consegue
 * fabricar nem esticar um token.
 *
 * Sem "server-only" de propósito: o proxy.ts também importa este arquivo.
 */
import { createHmac, timingSafeEqual } from "node:crypto";

export const COOKIE_SESSAO = "gcf_sessao";
export const DURACAO_SESSAO_MS = 7 * 24 * 60 * 60 * 1000; // 7 dias

function segredo() {
  const valor = process.env.SESSAO_SEGREDO;
  // Sem segredo (ou curto demais) ninguém entra: falha fechada, nunca aberta.
  return valor && valor.length >= 32 ? valor : null;
}

function assinar(expiraEm: number, chave: string) {
  return createHmac("sha256", chave).update(String(expiraEm)).digest("base64url");
}

export function criarToken(agora = Date.now()) {
  const chave = segredo();
  if (!chave) throw new Error("SESSAO_SEGREDO ausente no .env. Rode: npm run criar-acesso");
  const expiraEm = agora + DURACAO_SESSAO_MS;
  return `${expiraEm}.${assinar(expiraEm, chave)}`;
}

export function tokenValido(token: string | undefined, agora = Date.now()) {
  const chave = segredo();
  if (!chave || !token) return false;

  const [prazo, assinatura] = token.split(".");
  const expiraEm = Number(prazo);
  if (!Number.isFinite(expiraEm) || expiraEm < agora || !assinatura) return false;

  const esperada = Buffer.from(assinar(expiraEm, chave));
  const recebida = Buffer.from(assinatura);
  // timingSafeEqual: compara sem "vazar" pelo tempo quantos caracteres batem.
  return esperada.length === recebida.length && timingSafeEqual(esperada, recebida);
}
