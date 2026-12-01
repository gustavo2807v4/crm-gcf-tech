import { type NextRequest, NextResponse } from "next/server";
import { COOKIE_SESSAO, tokenValido } from "@/lib/auth/token";

/**
 * Roda antes de toda página (o antigo "middleware", renomeado no Next 16).
 * Sem sessão válida → /login, guardando para onde a pessoa queria ir.
 * Logado e abrindo /login → manda para o painel.
 *
 * A API (/api) fica de fora: ela tem a própria proteção (x-api-key).
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const logado = tokenValido(request.cookies.get(COOKIE_SESSAO)?.value);

  if (pathname === "/login") {
    return logado ? NextResponse.redirect(new URL("/", request.url)) : NextResponse.next();
  }
  if (logado) return NextResponse.next();

  const login = new URL("/login", request.url);
  if (pathname !== "/") login.searchParams.set("de", pathname + search);
  return NextResponse.redirect(login);
}

export const config = {
  // Tudo, menos: API, arquivos internos do Next, logo e ícone.
  matcher: ["/((?!api|_next/static|_next/image|brand/|icon\\.svg).*)"],
};
