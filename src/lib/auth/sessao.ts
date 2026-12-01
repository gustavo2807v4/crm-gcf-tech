import "server-only";
import { timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { senhaConfere } from "./senha";
import { COOKIE_SESSAO, DURACAO_SESSAO_MS, criarToken, tokenValido } from "./token";

/** O acesso foi configurado (npm run criar-acesso)? */
export function acessoConfigurado() {
  return Boolean(
    process.env.PAINEL_EMAIL && process.env.PAINEL_SENHA_HASH && process.env.SESSAO_SEGREDO,
  );
}

/** Nome mostrado na sidebar (opcional no .env). */
export function nomeDoUsuario() {
  return process.env.PAINEL_NOME || "Administrador";
}

export function credenciaisConferem(email: string, senha: string) {
  const esperado = Buffer.from((process.env.PAINEL_EMAIL ?? "").trim().toLowerCase());
  const recebido = Buffer.from(email.trim().toLowerCase());
  const emailOk = esperado.length === recebido.length && timingSafeEqual(esperado, recebido);
  // Confere a senha mesmo com e-mail errado: assim o tempo de resposta não
  // revela se o e-mail existe.
  const senhaOk = senhaConfere(senha, process.env.PAINEL_SENHA_HASH);
  return emailOk && senhaOk;
}

export async function iniciarSessao() {
  (await cookies()).set(COOKIE_SESSAO, criarToken(), {
    httpOnly: true, // o JavaScript da página não consegue ler o cookie
    sameSite: "lax", // não vai junto em formulários de outros sites
    secure: process.env.NODE_ENV === "production", // só HTTPS quando estiver no ar
    path: "/",
    maxAge: DURACAO_SESSAO_MS / 1000,
  });
}

export async function encerrarSessao() {
  (await cookies()).delete(COOKIE_SESSAO);
}

/**
 * Checagem "de verdade", perto dos dados. O proxy já barra quem não está
 * logado, mas toda Server Action confere de novo: ela pode ser chamada
 * diretamente, sem passar pela página.
 */
export async function sessaoValida() {
  return tokenValido((await cookies()).get(COOKIE_SESSAO)?.value);
}
