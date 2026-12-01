"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { mudarStatusMensalidade } from "@/app/(painel)/mensalidades/actions";
import { Button } from "@/components/ui/button";
import type { StatusMensalidade } from "@/generated/prisma/enums";

/** Alterna ativa <-> cancelada com um clique. */
export function BotaoStatusMensalidade({ id, status }: { id: string; status: StatusMensalidade }) {
  const [salvando, iniciar] = useTransition();
  const novo: StatusMensalidade = status === "ativa" ? "cancelada" : "ativa";

  return (
    <Button
      variant="outline"
      size="xs"
      disabled={salvando}
      onClick={() =>
        iniciar(async () => {
          const r = await mudarStatusMensalidade(id, novo);
          if (r.ok) toast.success(r.mensagem);
          else toast.error(r.mensagem);
        })
      }
    >
      {salvando ? "…" : status === "ativa" ? "Cancelar" : "Reativar"}
    </Button>
  );
}
