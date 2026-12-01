"use client";

import { type FormEvent, startTransition, useActionState, useEffect } from "react";
import { toast } from "sonner";
import { ESTADO_INICIAL, type EstadoAcao } from "@/lib/estado-acao";

/**
 * Liga um <form> a uma Server Action:
 *  - `useActionState` guarda a última resposta e o estado "enviando";
 *  - quando chega resposta nova, mostra o toast e chama `aoSalvar` se deu certo.
 *
 * Usamos `onSubmit` em vez de `<form action>` de propósito: com `action`, o
 * React 19 limpa o formulário ao terminar — e o usuário perderia o que
 * digitou quando a validação falha.
 */
export function useFormulario(
  acao: (estado: EstadoAcao, formData: FormData) => Promise<EstadoAcao>,
  aoSalvar?: () => void,
) {
  const [estado, enviar, enviando] = useActionState(acao, ESTADO_INICIAL);

  useEffect(() => {
    if (!estado.enviadoEm) return;
    if (estado.ok) {
      toast.success(estado.mensagem);
      aoSalvar?.();
    } else if (estado.mensagem) {
      toast.error(estado.mensagem);
    }
    // Só reage a uma resposta nova (enviadoEm muda a cada envio).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [estado.enviadoEm]);

  function onSubmit(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const dados = new FormData(evento.currentTarget);
    startTransition(() => enviar(dados));
  }

  return { onSubmit, enviando, erros: estado.erros ?? {} };
}
