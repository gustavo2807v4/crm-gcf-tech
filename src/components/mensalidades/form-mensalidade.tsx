"use client";

import { type ReactNode, useState } from "react";
import { salvarMensalidade } from "@/app/(painel)/mensalidades/actions";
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
import type { Mensalidade } from "@/generated/prisma/client";
import { hoje, paraISO } from "@/lib/datas";
import { centavosParaInput } from "@/lib/dinheiro";
import { ROTULO_STATUS_MENSALIDADE } from "@/lib/rotulos";

const OPCOES_STATUS = Object.entries(ROTULO_STATUS_MENSALIDADE).map(([valor, rotulo]) => ({
  valor,
  rotulo,
}));

export type OpcoesMensalidade = {
  clientes: { id: string; nome: string; empresa: string | null }[];
  servicos: { id: string; nome: string; tipo: string; precoPadrao: number }[];
};

type Props = OpcoesMensalidade & {
  mensalidade?: Mensalidade;
  clienteIdInicial?: string;
  gatilho: ReactNode;
};

export function FormMensalidade({ gatilho, ...props }: Props) {
  const [aberto, setAberto] = useState(false);

  return (
    <Dialog open={aberto} onOpenChange={setAberto}>
      <DialogTrigger asChild>{gatilho}</DialogTrigger>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{props.mensalidade ? "Editar mensalidade" : "Nova mensalidade"}</DialogTitle>
          <DialogDescription>Contrato de receita recorrente (entra no MRR enquanto ativo).</DialogDescription>
        </DialogHeader>
        {aberto && <Campos {...props} aoSalvar={() => setAberto(false)} />}
      </DialogContent>
    </Dialog>
  );
}

function Campos({
  mensalidade,
  clientes,
  servicos,
  clienteIdInicial,
  aoSalvar,
}: Omit<Props, "gatilho"> & { aoSalvar: () => void }) {
  const acao = salvarMensalidade.bind(null, mensalidade?.id ?? null);
  const { onSubmit, enviando, erros } = useFormulario(acao, aoSalvar);
  const [descricao, setDescricao] = useState(mensalidade?.descricao ?? "");
  const [valor, setValor] = useState(mensalidade ? centavosParaInput(mensalidade.valorMensal) : "");

  // Escolher um serviço do catálogo preenche descrição e valor (se vazios).
  function aoEscolherServico(id: string) {
    const servico = servicos.find((s) => s.id === id);
    if (!servico) return;
    if (!descricao) setDescricao(servico.nome);
    if (!valor) setValor(centavosParaInput(servico.precoPadrao));
  }

  // Serviços mensais primeiro: são os que normalmente viram mensalidade.
  const opcoesServico = [...servicos]
    .sort((a, b) => Number(b.tipo === "mensal") - Number(a.tipo === "mensal"))
    .map((s) => ({ valor: s.id, rotulo: s.nome }));

  return (
    <form onSubmit={onSubmit} className="grid gap-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo nome="clienteId" rotulo="Cliente *" erro={erros.clienteId}>
          <SelectCampo
            nome="clienteId"
            opcoes={clientes.map((c) => ({ valor: c.id, rotulo: c.empresa ?? c.nome }))}
            valorInicial={mensalidade?.clienteId ?? clienteIdInicial}
            invalido={!!erros.clienteId}
          />
        </Campo>
        <Campo nome="servicoId" rotulo="Serviço do catálogo" erro={erros.servicoId}>
          <SelectCampo
            nome="servicoId"
            opcoes={opcoesServico}
            valorInicial={mensalidade?.servicoId}
            opcional
            aoMudar={aoEscolherServico}
          />
        </Campo>
      </div>
      <Campo nome="descricao" rotulo="Descrição *" erro={erros.descricao}>
        <Input
          {...propsDoInput("descricao", erros.descricao)}
          value={descricao}
          onChange={(e) => setDescricao(e.target.value)}
          placeholder="Ex.: Manutenção do site"
        />
      </Campo>
      <div className="grid gap-4 sm:grid-cols-3">
        <Campo nome="valorMensal" rotulo="Valor mensal (R$) *" erro={erros.valorMensal}>
          <Input
            {...propsDoInput("valorMensal", erros.valorMensal)}
            value={valor}
            onChange={(e) => setValor(e.target.value)}
            placeholder="250,00"
            inputMode="decimal"
          />
        </Campo>
        <Campo nome="diaVencimento" rotulo="Dia do vencimento *" erro={erros.diaVencimento}>
          <Input
            {...propsDoInput("diaVencimento", erros.diaVencimento)}
            type="number"
            min={1}
            max={31}
            defaultValue={mensalidade?.diaVencimento ?? 10}
          />
        </Campo>
        <Campo nome="status" rotulo="Status" erro={erros.status}>
          <SelectCampo nome="status" opcoes={OPCOES_STATUS} valorInicial={mensalidade?.status ?? "ativa"} />
        </Campo>
        <Campo nome="inicio" rotulo="Início *" erro={erros.inicio}>
          <Input
            {...propsDoInput("inicio", erros.inicio)}
            type="date"
            defaultValue={paraISO(mensalidade?.inicio ?? hoje())}
          />
        </Campo>
        <Campo nome="fim" rotulo="Fim" erro={erros.fim} dica="Vazio = sem prazo.">
          <Input
            {...propsDoInput("fim", erros.fim)}
            type="date"
            defaultValue={mensalidade?.fim ? paraISO(mensalidade.fim) : ""}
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
