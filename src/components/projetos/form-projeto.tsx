"use client";

import { type ReactNode, useState } from "react";
import { salvarProjeto } from "@/app/(painel)/projetos/actions";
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
import type { Projeto } from "@/generated/prisma/client";
import { paraISO } from "@/lib/datas";
import { centavosParaInput } from "@/lib/dinheiro";
import { ROTULO_STATUS_PROJETO } from "@/lib/rotulos";

const OPCOES_STATUS = Object.entries(ROTULO_STATUS_PROJETO).map(([valor, rotulo]) => ({
  valor,
  rotulo,
}));

export type OpcoesProjeto = {
  clientes: { id: string; nome: string; empresa: string | null }[];
  servicos: { id: string; nome: string; precoPadrao: number }[];
};

type Props = OpcoesProjeto & {
  projeto?: Projeto;
  /** Na ficha do cliente, o cliente já vem escolhido. */
  clienteIdInicial?: string;
  gatilho: ReactNode;
};

export function FormProjeto({ gatilho, ...props }: Props) {
  const [aberto, setAberto] = useState(false);

  return (
    <Dialog open={aberto} onOpenChange={setAberto}>
      <DialogTrigger asChild>{gatilho}</DialogTrigger>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{props.projeto ? "Editar projeto" : "Novo projeto"}</DialogTitle>
          <DialogDescription>Um serviço entregue ou em andamento para um cliente.</DialogDescription>
        </DialogHeader>
        {aberto && <Campos {...props} aoSalvar={() => setAberto(false)} />}
      </DialogContent>
    </Dialog>
  );
}

function Campos({
  projeto,
  clientes,
  servicos,
  clienteIdInicial,
  aoSalvar,
}: Omit<Props, "gatilho"> & { aoSalvar: () => void }) {
  const acao = salvarProjeto.bind(null, projeto?.id ?? null);
  const { onSubmit, enviando, erros } = useFormulario(acao, aoSalvar);
  // Controlado para poder sugerir o preço padrão ao escolher o serviço.
  const [valor, setValor] = useState(projeto ? centavosParaInput(projeto.valor) : "");

  function aoEscolherServico(id: string) {
    const servico = servicos.find((s) => s.id === id);
    if (servico && !valor) setValor(centavosParaInput(servico.precoPadrao));
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-4" noValidate>
      <Campo nome="titulo" rotulo="Título *" erro={erros.titulo}>
        <Input
          {...propsDoInput("titulo", erros.titulo)}
          defaultValue={projeto?.titulo}
          placeholder="Ex.: Site institucional Clínica Renova"
          autoFocus
        />
      </Campo>
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo nome="clienteId" rotulo="Cliente *" erro={erros.clienteId}>
          <SelectCampo
            nome="clienteId"
            opcoes={clientes.map((c) => ({ valor: c.id, rotulo: c.empresa ?? c.nome }))}
            valorInicial={projeto?.clienteId ?? clienteIdInicial}
            invalido={!!erros.clienteId}
          />
        </Campo>
        <Campo nome="servicoId" rotulo="Serviço *" erro={erros.servicoId}>
          <SelectCampo
            nome="servicoId"
            opcoes={servicos.map((s) => ({ valor: s.id, rotulo: s.nome }))}
            valorInicial={projeto?.servicoId}
            invalido={!!erros.servicoId}
            aoMudar={aoEscolherServico}
          />
        </Campo>
        <Campo nome="status" rotulo="Status" erro={erros.status}>
          <SelectCampo nome="status" opcoes={OPCOES_STATUS} valorInicial={projeto?.status ?? "em_andamento"} />
        </Campo>
        <Campo nome="valor" rotulo="Valor (R$) *" erro={erros.valor}>
          <Input
            {...propsDoInput("valor", erros.valor)}
            value={valor}
            onChange={(e) => setValor(e.target.value)}
            placeholder="2.500,00"
            inputMode="decimal"
          />
        </Campo>
        <Campo nome="dataInicio" rotulo="Início" erro={erros.dataInicio}>
          <Input
            {...propsDoInput("dataInicio", erros.dataInicio)}
            type="date"
            defaultValue={projeto?.dataInicio ? paraISO(projeto.dataInicio) : ""}
          />
        </Campo>
        <Campo
          nome="dataEntrega"
          rotulo="Entrega"
          erro={erros.dataEntrega}
          dica="Prevista ou realizada. Vazia + Entregue = hoje."
        >
          <Input
            {...propsDoInput("dataEntrega", erros.dataEntrega)}
            type="date"
            defaultValue={projeto?.dataEntrega ? paraISO(projeto.dataEntrega) : ""}
          />
        </Campo>
      </div>
      <Campo nome="linkDoProjeto" rotulo="Link do projeto" erro={erros.linkDoProjeto}>
        <Input
          {...propsDoInput("linkDoProjeto", erros.linkDoProjeto)}
          type="url"
          defaultValue={projeto?.linkDoProjeto ?? ""}
          placeholder="https://"
        />
      </Campo>
      <Campo nome="observacoes" rotulo="Observações" erro={erros.observacoes}>
        <Textarea
          {...propsDoInput("observacoes", erros.observacoes)}
          defaultValue={projeto?.observacoes ?? ""}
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
