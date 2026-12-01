"use server";

import { redirect } from "next/navigation";
import { acessoConfigurado, credenciaisConferem, encerrarSessao, iniciarSessao } from "@/lib/auth/sessao";

/** `email` volta para o formulário não ficar vazio depois de um erro. */
export type EstadoLogin = { erro?: string; email?: string };

/** Só aceita caminhos internos ("/clientes"), nunca "//site-malicioso.com". */
function destinoSeguro(valor: FormDataEntryValue | null) {
  const caminho = typeof valor === "string" ? valor : "";
  return caminho.startsWith("/") && !caminho.startsWith("//") ? caminho : "/";
}

export async function entrar(_anterior: EstadoLogin, formData: FormData): Promise<EstadoLogin> {
  if (!acessoConfigurado()) {
    return { erro: "O acesso ainda não foi configurado. Rode npm run criar-acesso no terminal." };
  }

  const email = String(formData.get("email") ?? "");
  const senha = String(formData.get("senha") ?? "");
  if (!credenciaisConferem(email, senha)) {
    // Uma pequena espera deixa tentativas em massa bem mais lentas.
    await new Promise((resolver) => setTimeout(resolver, 600));
    return { erro: "E-mail ou senha incorretos.", email };
  }

  await iniciarSessao();
  redirect(destinoSeguro(formData.get("de")));
}

export async function sair() {
  await encerrarSessao();
  redirect("/login");
}
