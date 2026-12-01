"use client";

import { EyeIcon, EyeOffIcon, LoaderCircleIcon, LockIcon } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useActionState, useState } from "react";
import { entrar, type EstadoLogin } from "@/app/login/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function FormLogin() {
  const [estado, acao, enviando] = useActionState<EstadoLogin, FormData>(entrar, {});
  const [verSenha, setVerSenha] = useState(false);
  // Para onde a pessoa queria ir antes de cair no login (o proxy guarda em ?de=).
  const de = useSearchParams().get("de") ?? "/";

  return (
    <form action={acao} className="grid gap-5">
      <input type="hidden" name="de" value={de} />

      <div className="grid gap-2">
        <Label htmlFor="email">E-mail</Label>
        {/* key: o React 19 limpa o formulário depois do envio; o key recria o campo já com o e-mail digitado. */}
        <Input
          key={estado.email}
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          defaultValue={estado.email}
          required
          autoFocus
          className="h-11"
        />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="senha">Senha</Label>
        <div className="relative">
          <Input
            id="senha"
            name="senha"
            type={verSenha ? "text" : "password"}
            autoComplete="current-password"
            required
            className="h-11 pr-11"
          />
          <button
            type="button"
            onClick={() => setVerSenha((v) => !v)}
            className="absolute inset-y-0 right-0 grid w-11 place-items-center text-muted-foreground hover:text-foreground"
            aria-label={verSenha ? "Esconder senha" : "Mostrar senha"}
          >
            {verSenha ? <EyeOffIcon className="size-4" /> : <EyeIcon className="size-4" />}
          </button>
        </div>
      </div>

      {estado.erro && (
        <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {estado.erro}
        </p>
      )}

      <Button type="submit" size="lg" className="h-11 text-sm font-semibold" disabled={enviando}>
        {enviando ? <LoaderCircleIcon className="animate-spin" /> : <LockIcon />}
        {enviando ? "Entrando…" : "Entrar"}
      </Button>
    </form>
  );
}
