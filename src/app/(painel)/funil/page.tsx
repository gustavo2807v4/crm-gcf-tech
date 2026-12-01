import { AlarmClockIcon, CircleDollarSignIcon, PercentIcon, PlusIcon, TargetIcon, TimerIcon } from "lucide-react";
import type { Metadata } from "next";
import { CardMetrica } from "@/components/dashboard/card-metrica";
import { Filtros } from "@/components/filtros";
import { FormOportunidade } from "@/components/funil/form-oportunidade";
import { KanbanFunil } from "@/components/funil/kanban-funil";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import {
  DIAS_PARADO,
  listarOpcoesDeClientes,
  listarOpcoesDeServicos,
  listarOportunidades,
  resumoFunil,
} from "@/lib/data";
import { formatarMoeda } from "@/lib/dinheiro";
import { texto } from "@/lib/params";

export const metadata: Metadata = { title: "Funil de vendas" };

export default async function FunilPage({ searchParams }: PageProps<"/funil">) {
  const busca = texto((await searchParams).busca);
  const [oportunidades, resumo, clientes, servicos] = await Promise.all([
    listarOportunidades({ busca, apenasRecentes: true }),
    resumoFunil(),
    listarOpcoesDeClientes(),
    listarOpcoesDeServicos(),
  ]);
  const { ultimos90Dias: u90 } = resumo;

  return (
    <>
      <PageHeader
        titulo="Funil de vendas"
        descricao="Do primeiro contato à venda fechada. Arraste os negócios entre as etapas."
        acoes={
          <FormOportunidade
            clientes={clientes}
            gatilho={
              <Button>
                <PlusIcon /> Nova oportunidade
              </Button>
            }
          />
        }
      />

      <div className="mb-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <CardMetrica
          destaque
          titulo="Em negociação"
          icone={CircleDollarSignIcon}
          valor={formatarMoeda(resumo.pipeline.valor)}
          detalhe={
            <>
              <span className="text-marca-suave">+ {formatarMoeda(resumo.pipeline.valorMensal)}/mês</span> · {resumo.abertas}{" "}
              negócio(s) aberto(s)
            </>
          }
        />
        <CardMetrica
          titulo="Previsão ponderada"
          icone={TargetIcon}
          valor={formatarMoeda(resumo.previsao.valor)}
          detalhe={`+ ${formatarMoeda(resumo.previsao.valorMensal)}/mês · valor × chance de cada etapa`}
        />
        <CardMetrica
          titulo="Taxa de conversão"
          icone={PercentIcon}
          valor={u90.taxaConversao === null ? "—" : `${Math.round(u90.taxaConversao * 100)}%`}
          detalhe={`${u90.ganhas} ganho(s) · ${u90.perdidas} perdido(s) em 90 dias`}
        />
        <CardMetrica
          titulo="Ciclo de venda"
          icone={TimerIcon}
          valor={u90.cicloMedioDias === null ? "—" : `${u90.cicloMedioDias} dias`}
          detalhe="em média, do primeiro contato até fechar"
        />
      </div>

      {resumo.paradas > 0 && (
        <p className="mb-4 flex items-center gap-2 rounded-lg border border-atencao/30 bg-atencao/10 px-3 py-2 text-sm">
          <AlarmClockIcon className="size-4 shrink-0 text-atencao" />
          <span>
            <span className="font-medium text-atencao">{resumo.paradas} negócio(s) parado(s)</span> há {DIAS_PARADO} dias
            ou mais na mesma etapa. Vale um follow-up.
          </span>
        </p>
      )}

      <Filtros busca={{ valor: busca }} placeholderBusca="Buscar por negócio ou cliente…" />

      <KanbanFunil oportunidades={oportunidades} opcoes={{ clientes, servicos }} />
    </>
  );
}
