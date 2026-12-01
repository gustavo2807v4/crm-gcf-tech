"use client";

import { type ReactNode, useState } from "react";
import { registrarVendaAction } from "@/app/(painel)/clientes/actions";
import { Campo, propsDoInput } from "@/components/form/campo";
import { SelectCampo } from "@/components/form/select-campo";
import { useFormulario } from "@/components/form/use-formulario";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import { hoje, paraISO } from "@/lib/datas";
import { centavosParaInput, formatarMoeda, paraCentavos } from "@/lib/dinheiro";
import { cn } from "@/lib/utils";

type ServicoOpcao = { id: string; nome: string; tipo: string; precoPadrao: number };

type Props = {
  clientes: { id: string; nome: string; empresa: string | null }[];
  servicos: ServicoOpcao[];
  /** Na ficha do cliente, o cliente já vem escolhido. */
  clienteIdInicial?: string;
  /** Botão que abre o diálogo. Sem ele, quem usa controla `aberto` (ex.: o funil, ao ganhar). */
  gatilho?: ReactNode;
  aberto?: boolean;
  aoMudarAberto?: (aberto: boolean) => void;
  /** Valores negociados no funil (ao ganhar), mostrados como referência. */
  negociado?: { titulo: string; valor: number; valorMensal: number };
};

/**
 * "Registrar venda": marque vários serviços do catálogo de uma vez.
 * Pontuais viram projetos; mensais viram mensalidades (entram no MRR).
 */
export function FormVenda({ gatilho, aberto: abertoExterno, aoMudarAberto, ...props }: Props) {
  const [abertoInterno, setAbertoInterno] = useState(false);
  // "Controlado" quando o pai passa `aberto`; senão o próprio botão controla.
  const aberto = abertoExterno ?? abertoInterno;
  const setAberto = aoMudarAberto ?? setAbertoInterno;

  return (
    <Dialog open={aberto} onOpenChange={setAberto}>
      {gatilho && <DialogTrigger asChild>{gatilho}</DialogTrigger>}
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Registrar venda</DialogTitle>
          <DialogDescription>
            Marque tudo o que foi vendido. Serviços pontuais viram projetos; mensais viram
            mensalidades e entram no MRR.
          </DialogDescription>
        </DialogHeader>
        {aberto && <Campos {...props} aoSalvar={() => setAberto(false)} />}
      </DialogContent>
    </Dialog>
  );
}

function Campos({
  clientes,
  servicos,
  clienteIdInicial,
  aoSalvar,
  negociado,
}: Omit<Props, "gatilho" | "aberto" | "aoMudarAberto"> & { aoSalvar: () => void }) {
  const { onSubmit, enviando, erros } = useFormulario(registrarVendaAction, aoSalvar);
  // servicoId -> valor digitado (texto). Presente no objeto = marcado.
  const [marcados, setMarcados] = useState<Record<string, string>>({});
  const hojeData = hoje();

  function alternar(servico: ServicoOpcao, marcado: boolean) {
    setMarcados((atual) => {
      const novo = { ...atual };
      if (marcado) novo[servico.id] = centavosParaInput(servico.precoPadrao);
      else delete novo[servico.id];
      return novo;
    });
  }

  const pontuais = servicos.filter((s) => s.tipo === "pontual");
  const mensais = servicos.filter((s) => s.tipo === "mensal");
  const somar = (lista: ServicoOpcao[]) =>
    lista.reduce((soma, s) => soma + (s.id in marcados ? (paraCentavos(marcados[s.id]) ?? 0) : 0), 0);
  const totalPontual = somar(pontuais);
  const totalMensal = somar(mensais);
  const temMensal = mensais.some((s) => s.id in marcados);
  const itens = Object.entries(marcados).map(([servicoId, valor]) => ({ servicoId, valor }));

  return (
    <form onSubmit={onSubmit} className="grid gap-4" noValidate>
      {/* Os itens vão como JSON num campo escondido (FormData só carrega texto). */}
      <input type="hidden" name="itens" value={JSON.stringify(itens)} />

      {negociado && (
        <p className="rounded-lg border border-marca/30 bg-marca/10 px-3 py-2 text-sm">
          Negociado em <span className="font-medium">“{negociado.titulo}”</span>:{" "}
          <span className="font-medium tabular-nums">{formatarMoeda(negociado.valor)}</span>
          {negociado.valorMensal > 0 && (
            <span className="tabular-nums"> + {formatarMoeda(negociado.valorMensal)}/mês</span>
          )}
          . Marque os serviços e ajuste os valores para bater com o combinado.
        </p>
      )}

      <Campo nome="clienteId" rotulo="Cliente *" erro={erros.clienteId}>
        <SelectCampo
          nome="clienteId"
          opcoes={clientes.map((c) => ({ valor: c.id, rotulo: c.empresa ?? c.nome }))}
          valorInicial={clienteIdInicial}
          invalido={!!erros.clienteId}
        />
      </Campo>

      <div className="grid max-h-[45vh] gap-4 overflow-y-auto pr-1">
        <GrupoServicos
          titulo="Projetos (pagamento único)"
          servicos={pontuais}
          marcados={marcados}
          aoAlternar={alternar}
          aoMudarValor={(id, v) => setMarcados((a) => ({ ...a, [id]: v }))}
        />
        <GrupoServicos
          titulo="Mensais (entram no MRR)"
          sufixo="/mês"
          servicos={mensais}
          marcados={marcados}
          aoAlternar={alternar}
          aoMudarValor={(id, v) => setMarcados((a) => ({ ...a, [id]: v }))}
        />
      </div>
      {erros.itens && <p className="text-xs text-destructive">{erros.itens}</p>}

      <div className="grid gap-4 sm:grid-cols-2">
        <Campo nome="inicio" rotulo="Data da venda / início *" erro={erros.inicio}>
          <Input {...propsDoInput("inicio", erros.inicio)} type="date" defaultValue={paraISO(hojeData)} />
        </Campo>
        <Campo
          nome="diaVencimento"
          rotulo="Dia de vencimento das mensais"
          erro={erros.diaVencimento}
          dica={temMensal ? undefined : "Só usado se marcar algum serviço mensal."}
        >
          <Input
            {...propsDoInput("diaVencimento", erros.diaVencimento)}
            type="number"
            min={1}
            max={31}
            defaultValue={hojeData.getUTCDate()}
          />
        </Campo>
      </div>

      <DialogFooter className="items-center sm:justify-between">
        <p className="text-sm text-muted-foreground tabular-nums">
          {itens.length === 0 ? (
            "Nenhum serviço marcado"
          ) : (
            <>
              <span className="font-medium text-foreground">{formatarMoeda(totalPontual)}</span> em projetos
              {" · "}
              <span className="font-medium text-foreground">+{formatarMoeda(totalMensal)}</span>/mês no MRR
            </>
          )}
        </p>
        <Button type="submit" disabled={enviando || itens.length === 0}>
          {enviando ? "Salvando…" : `Registrar ${itens.length || ""} ${itens.length === 1 ? "item" : "itens"}`}
        </Button>
      </DialogFooter>
    </form>
  );
}

function GrupoServicos({
  titulo,
  sufixo,
  servicos,
  marcados,
  aoAlternar,
  aoMudarValor,
}: {
  titulo: string;
  sufixo?: string;
  servicos: ServicoOpcao[];
  marcados: Record<string, string>;
  aoAlternar: (s: ServicoOpcao, marcado: boolean) => void;
  aoMudarValor: (id: string, valor: string) => void;
}) {
  if (servicos.length === 0) return null;

  return (
    <fieldset className="grid gap-1">
      <legend className="mb-1 text-xs font-medium text-muted-foreground">{titulo}</legend>
      {servicos.map((s) => {
        const marcado = s.id in marcados;
        const idCheck = `servico-${s.id}`;
        return (
          <div
            key={s.id}
            className={cn(
              "flex items-center gap-3 rounded-md border px-3 py-2 transition-colors",
              marcado && "border-marca/40 bg-marca/5",
            )}
          >
            <Checkbox id={idCheck} checked={marcado} onCheckedChange={(v) => aoAlternar(s, v === true)} />
            <label htmlFor={idCheck} className="min-w-0 flex-1 cursor-pointer text-sm">
              {s.nome}
              {!marcado && (
                <span className="ml-2 text-xs text-muted-foreground tabular-nums">
                  {formatarMoeda(s.precoPadrao)}
                  {sufixo}
                </span>
              )}
            </label>
            {marcado && (
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-muted-foreground">R$</span>
                <Input
                  value={marcados[s.id]}
                  onChange={(e) => aoMudarValor(s.id, e.target.value)}
                  inputMode="decimal"
                  aria-label={`Valor de ${s.nome}`}
                  className="h-7 w-28 text-right tabular-nums"
                />
                {sufixo && <span className="w-8 text-xs text-muted-foreground">{sufixo}</span>}
              </div>
            )}
          </div>
        );
      })}
    </fieldset>
  );
}
