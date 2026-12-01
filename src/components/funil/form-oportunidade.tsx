"use client";

import { Trash2Icon, UserPlusIcon, UsersIcon } from "lucide-react";
import { type ReactNode, useState } from "react";
import { excluirOportunidadeAction, salvarOportunidade } from "@/app/(painel)/funil/actions";
import { ConfirmarExclusao } from "@/components/confirmar-exclusao";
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
import type { Oportunidade } from "@/generated/prisma/client";
import type { EtapaFunil } from "@/generated/prisma/enums";
import { paraISO } from "@/lib/datas";
import { centavosParaInput } from "@/lib/dinheiro";
import { ORIGENS, PROBABILIDADE_ETAPA, ROTULO_ETAPA } from "@/lib/rotulos";

const OPCOES_ETAPA = (Object.keys(ROTULO_ETAPA) as EtapaFunil[]).map((etapa) => ({
  valor: etapa,
  rotulo: `${ROTULO_ETAPA[etapa]} · ${Math.round(PROBABILIDADE_ETAPA[etapa] * 100)}%`,
}));

export type OpcoesOportunidade = {
  clientes: { id: string; nome: string; empresa: string | null }[];
};

type Props = OpcoesOportunidade & {
  oportunidade?: Oportunidade;
  /** Na ficha do cliente, o cliente já vem escolhido. */
  clienteIdInicial?: string;
  /** Coluna do kanban onde o "+" foi clicado. */
  etapaInicial?: EtapaFunil;
  gatilho: ReactNode;
};

export function FormOportunidade({ gatilho, ...props }: Props) {
  const [aberto, setAberto] = useState(false);

  return (
    <Dialog open={aberto} onOpenChange={setAberto}>
      <DialogTrigger asChild>{gatilho}</DialogTrigger>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{props.oportunidade ? "Editar oportunidade" : "Nova oportunidade"}</DialogTitle>
          <DialogDescription>
            Um negócio em andamento. Os valores são estimativas; na hora de fechar você confirma na venda.
          </DialogDescription>
        </DialogHeader>
        {aberto && <Campos {...props} aoSalvar={() => setAberto(false)} />}
      </DialogContent>
    </Dialog>
  );
}

function Campos({
  oportunidade,
  clientes,
  clienteIdInicial,
  etapaInicial,
  aoSalvar,
}: Omit<Props, "gatilho"> & { aoSalvar: () => void }) {
  const acao = salvarOportunidade.bind(null, oportunidade?.id ?? null);
  const { onSubmit, enviando, erros } = useFormulario(acao, aoSalvar);
  // Cliente já cadastrado ou contato novo (vira prospect ao salvar).
  const [contatoNovo, setContatoNovo] = useState(false);

  return (
    <form onSubmit={onSubmit} className="grid gap-4" noValidate>
      <Campo nome="titulo" rotulo="Título *" erro={erros.titulo}>
        <Input
          {...propsDoInput("titulo", erros.titulo)}
          defaultValue={oportunidade?.titulo}
          placeholder="Ex.: Site + Google Meu Negócio"
          autoFocus
        />
      </Campo>

      <div className="grid gap-2 rounded-lg border p-3">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">{contatoNovo ? "Contato novo" : "Cliente"}</span>
          <Button type="button" variant="ghost" size="sm" onClick={() => setContatoNovo((v) => !v)}>
            {contatoNovo ? <UsersIcon /> : <UserPlusIcon />}
            {contatoNovo ? "Escolher cadastrado" : "Contato novo"}
          </Button>
        </div>
        {contatoNovo ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <input type="hidden" name="clienteId" value="" />
            <Campo nome="novoClienteEmpresa" rotulo="Empresa" erro={erros.novoClienteEmpresa}>
              <Input {...propsDoInput("novoClienteEmpresa", erros.novoClienteEmpresa)} placeholder="Ex.: Clínica Renova" />
            </Campo>
            <Campo nome="novoClienteNome" rotulo="Nome do contato" erro={erros.clienteId}>
              <Input {...propsDoInput("novoClienteNome", erros.clienteId)} placeholder="Ex.: Ana Souza" />
            </Campo>
            <p className="text-xs text-muted-foreground sm:col-span-2">
              Entra em Clientes como <span className="font-medium text-foreground">prospect</span>. Complete os dados depois na ficha.
            </p>
          </div>
        ) : (
          <Campo nome="clienteId" rotulo="Cliente cadastrado" erro={erros.clienteId}>
            <SelectCampo
              nome="clienteId"
              opcoes={clientes.map((c) => ({ valor: c.id, rotulo: c.empresa ?? c.nome }))}
              valorInicial={oportunidade?.clienteId ?? clienteIdInicial}
              invalido={!!erros.clienteId}
            />
          </Campo>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Campo nome="etapa" rotulo="Etapa" erro={erros.etapa} dica="% = chance de fechar, usada na previsão.">
          <SelectCampo nome="etapa" opcoes={OPCOES_ETAPA} valorInicial={oportunidade?.etapa ?? etapaInicial ?? "lead"} />
        </Campo>
        <Campo nome="origem" rotulo="Origem" erro={erros.origem}>
          {/* list + datalist: sugere as origens comuns, mas aceita qualquer texto. */}
          <Input
            {...propsDoInput("origem", erros.origem)}
            list="origens"
            defaultValue={oportunidade?.origem ?? ""}
            placeholder="Instagram, Indicação…"
          />
          <datalist id="origens">
            {ORIGENS.map((o) => (
              <option key={o} value={o} />
            ))}
          </datalist>
        </Campo>
        <Campo nome="valor" rotulo="Valor único (R$)" erro={erros.valor} dica="Projetos: site, loja, landing…">
          <Input
            {...propsDoInput("valor", erros.valor)}
            defaultValue={oportunidade?.valor ? centavosParaInput(oportunidade.valor) : ""}
            placeholder="0,00"
            inputMode="decimal"
          />
        </Campo>
        <Campo nome="valorMensal" rotulo="Valor mensal (R$)" erro={erros.valorMensal} dica="Recorrente: manutenção, tráfego…">
          <Input
            {...propsDoInput("valorMensal", erros.valorMensal)}
            defaultValue={oportunidade?.valorMensal ? centavosParaInput(oportunidade.valorMensal) : ""}
            placeholder="0,00"
            inputMode="decimal"
          />
        </Campo>
        <Campo nome="previsaoFechamento" rotulo="Previsão de fechamento" erro={erros.previsaoFechamento}>
          <Input
            {...propsDoInput("previsaoFechamento", erros.previsaoFechamento)}
            type="date"
            defaultValue={oportunidade?.previsaoFechamento ? paraISO(oportunidade.previsaoFechamento) : ""}
          />
        </Campo>
      </div>

      <Campo nome="observacoes" rotulo="Observações" erro={erros.observacoes}>
        <Textarea
          {...propsDoInput("observacoes", erros.observacoes)}
          defaultValue={oportunidade?.observacoes ?? ""}
          rows={3}
          placeholder="O que o cliente precisa, objeções, próximos passos…"
        />
      </Campo>

      <DialogFooter className="sm:justify-between">
        {oportunidade ? (
          <ConfirmarExclusao
            acao={excluirOportunidadeAction.bind(null, oportunidade.id)}
            titulo="Excluir oportunidade?"
            descricao="Some do funil e das métricas de conversão. Para registrar que não fechou, prefira mover para Perdido."
            gatilho={
              <Button type="button" variant="ghost" className="text-destructive hover:text-destructive">
                <Trash2Icon /> Excluir
              </Button>
            }
          />
        ) : (
          <span />
        )}
        <Button type="submit" disabled={enviando}>
          {enviando ? "Salvando…" : "Salvar"}
        </Button>
      </DialogFooter>
    </form>
  );
}
