"use client";

import { type ReactNode, useState } from "react";
import { salvarServico } from "@/app/(painel)/servicos/actions";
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
import { Textarea } from "@/components/ui/textarea";
import type { Servico } from "@/generated/prisma/client";
import { centavosParaInput } from "@/lib/dinheiro";
import { ROTULO_TIPO_SERVICO } from "@/lib/rotulos";

const OPCOES_TIPO = Object.entries(ROTULO_TIPO_SERVICO).map(([valor, rotulo]) => ({ valor, rotulo }));

export function FormServico({ servico, gatilho }: { servico?: Servico; gatilho: ReactNode }) {
  const [aberto, setAberto] = useState(false);

  return (
    <Dialog open={aberto} onOpenChange={setAberto}>
      <DialogTrigger asChild>{gatilho}</DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{servico ? "Editar serviço" : "Novo serviço"}</DialogTitle>
          <DialogDescription>
            Item do catálogo. O preço padrão é sugerido ao criar projetos e mensalidades.
          </DialogDescription>
        </DialogHeader>
        {aberto && <Campos servico={servico} aoSalvar={() => setAberto(false)} />}
      </DialogContent>
    </Dialog>
  );
}

function Campos({ servico, aoSalvar }: { servico?: Servico; aoSalvar: () => void }) {
  const acao = salvarServico.bind(null, servico?.id ?? null);
  const { onSubmit, enviando, erros } = useFormulario(acao, aoSalvar);

  return (
    <form onSubmit={onSubmit} className="grid gap-4" noValidate>
      <Campo nome="nome" rotulo="Nome *" erro={erros.nome}>
        <Input {...propsDoInput("nome", erros.nome)} defaultValue={servico?.nome} autoFocus />
      </Campo>
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo nome="tipo" rotulo="Tipo *" erro={erros.tipo}>
          <SelectCampo
            nome="tipo"
            opcoes={OPCOES_TIPO}
            valorInicial={servico?.tipo}
            invalido={!!erros.tipo}
          />
        </Campo>
        <Campo
          nome="precoPadrao"
          rotulo="Preço padrão (R$) *"
          erro={erros.precoPadrao}
          dica="Mensal: valor por mês."
        >
          <Input
            {...propsDoInput("precoPadrao", erros.precoPadrao)}
            defaultValue={servico ? centavosParaInput(servico.precoPadrao) : ""}
            placeholder="2.500,00"
            inputMode="decimal"
          />
        </Campo>
      </div>
      <Campo nome="descricao" rotulo="Descrição" erro={erros.descricao}>
        <Textarea
          {...propsDoInput("descricao", erros.descricao)}
          defaultValue={servico?.descricao ?? ""}
          rows={3}
        />
      </Campo>
      <DialogFooter>
        <Button type="submit" disabled={enviando}>
          {enviando ? "Salvando…" : "Salvar"}
        </Button>
      </DialogFooter>
    </form>
  );
}
