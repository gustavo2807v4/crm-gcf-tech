"use client";

import { type ReactNode, useState } from "react";
import { salvarTarefa } from "@/app/(painel)/tarefas/actions";
import { Campo, propsDoInput } from "@/components/form/campo";
import { SelectCampo } from "@/components/form/select-campo";
import { useFormulario } from "@/components/form/use-formulario";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type { Tarefa } from "@/generated/prisma/client";
import { paraISO } from "@/lib/datas";

export type OpcoesTarefa = {
  clientes: { id: string; nome: string; empresa: string | null }[];
};

type Props = OpcoesTarefa & {
  tarefa?: Tarefa;
  clienteIdInicial?: string;
  /** "AAAA-MM-DD" de hoje, vindo do servidor (evita diferença de fuso no navegador). */
  hojeISO: string;
  gatilho: ReactNode;
};

export function FormTarefa({ gatilho, ...props }: Props) {
  const [aberto, setAberto] = useState(false);

  return (
    <Dialog open={aberto} onOpenChange={setAberto}>
      <DialogTrigger asChild>{gatilho}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{props.tarefa ? "Editar tarefa" : "Nova tarefa"}</DialogTitle>
          <DialogDescription>Um follow-up com data: ligar, mandar proposta, cobrar retorno…</DialogDescription>
        </DialogHeader>
        {aberto && <Campos {...props} aoSalvar={() => setAberto(false)} />}
      </DialogContent>
    </Dialog>
  );
}

function Campos({
  tarefa,
  clientes,
  clienteIdInicial,
  hojeISO,
  aoSalvar,
}: Omit<Props, "gatilho"> & { aoSalvar: () => void }) {
  const acao = salvarTarefa.bind(null, tarefa?.id ?? null);
  const { onSubmit, enviando, erros } = useFormulario(acao, aoSalvar);

  return (
    <form onSubmit={onSubmit} className="grid gap-4" noValidate>
      <Campo nome="titulo" rotulo="O que fazer *" erro={erros.titulo}>
        <Input
          {...propsDoInput("titulo", erros.titulo)}
          defaultValue={tarefa?.titulo}
          placeholder="Ex.: Ligar para saber da proposta"
          autoFocus
        />
      </Campo>
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo nome="vencimento" rotulo="Quando *" erro={erros.vencimento}>
          <Input
            {...propsDoInput("vencimento", erros.vencimento)}
            type="date"
            defaultValue={tarefa ? paraISO(tarefa.vencimento) : hojeISO}
          />
        </Campo>
        <Campo nome="clienteId" rotulo="Cliente" erro={erros.clienteId}>
          <SelectCampo
            nome="clienteId"
            opcional
            opcoes={clientes.map((c) => ({ valor: c.id, rotulo: c.empresa ?? c.nome }))}
            valorInicial={tarefa?.clienteId ?? clienteIdInicial}
          />
        </Campo>
      </div>
      <DialogFooter>
        <Button type="submit" disabled={enviando}>
          {enviando ? "Salvando…" : "Salvar"}
        </Button>
      </DialogFooter>
    </form>
  );
}
