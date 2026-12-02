"use server";

import { redirect } from "next/navigation";
import { acessoConfigurado, credenciaisConferem, encerrarSessao, iniciarSessao } from "@/lib/auth/sessao";
import { limparFalhas, minutosBloqueado, registrarFalha } from "@/lib/auth/limite-login";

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

  const espera = await minutosBloqueado();
  if (espera > 0) {
    return { erro: `Muitas tentativas erradas. Tente de novo em ${espera} min.`, email };
  }

  if (!credenciaisConferem(email, senha)) {
    await registrarFalha();
    // Uma pequena espera deixa tentativas em massa bem mais lentas.
    await new Promise((resolver) => setTimeout(resolver, 600));
    return { erro: "E-mail ou senha incorretos.", email };
  }

  await limparFalhas();
  await iniciarSessao();
  redirect(destinoSeguro(formData.get("de")));
}

export async function sair() {
  await encerrarSessao();
  redirect("/login");
}
