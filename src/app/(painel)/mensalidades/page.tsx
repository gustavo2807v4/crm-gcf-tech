import { PlusIcon } from "lucide-react";
import type { Metadata } from "next";
import { EstadoVazio } from "@/components/estado-vazio";
import { Filtros } from "@/components/filtros";
import { FormMensalidade } from "@/components/mensalidades/form-mensalidade";
import { SaudeRecorrente } from "@/components/mensalidades/saude-recorrente";
import { TabelaMensalidades } from "@/components/mensalidades/tabela-mensalidades";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { StatusMensalidade } from "@/generated/prisma/enums";
import {
  calcularMRR,
  listarMensalidades,
  listarOpcoesDeClientes,
  listarOpcoesDeServicos,
  resumoCobrancas,
  saudeRecorrente,
} from "@/lib/data";
import { formatarMoeda } from "@/lib/dinheiro";
import { texto, valorDoEnum } from "@/lib/params";
import { ROTULO_STATUS_MENSALIDADE } from "@/lib/rotulos";

export const metadata: Metadata = { title: "Mensalidades" };

export default async function MensalidadesPage({ searchParams }: PageProps<"/mensalidades">) {
  const params = await searchParams;
  const status = valorDoEnum(params.status, StatusMensalidade);
  const clienteId = texto(params.cliente);

  const [mensalidades, mrr, cobrancas, saude, clientes, servicos] = await Promise.all([
    listarMensalidades({ status, clienteId }),
    calcularMRR(),
    resumoCobrancas(),
    saudeRecorrente(),
    listarOpcoesDeClientes(),
    listarOpcoesDeServicos(),
  ]);
  const opcoes = { clientes, servicos };

  // Atrasadas no topo (a mais antiga primeiro); depois, o vencimento mais próximo.
  const prioridade = (m: (typeof mensalidades)[number]) =>
    m.cobranca?.situacao === "atrasada" ? -100_000 - m.cobranca.diasDeAtraso : (m.diasParaVencer ?? Infinity);
  const ordenadas = [...mensalidades].sort((a, b) => prioridade(a) - prioridade(b));
  const previstoNoMes = cobrancas.recebido + cobrancas.emAtraso + cobrancas.aVencer;

  return (
    <>
      <PageHeader
        titulo="Mensalidades"
        descricao="Contratos de receita recorrente."
        acoes={
          <FormMensalidade
            {...opcoes}
            gatilho={
              <Button>
                <PlusIcon /> Nova mensalidade
              </Button>
            }
          />
        }
      />

      {/* O retrato do mês: quanto já entrou, quanto está atrasado e quanto ainda vence. */}
      <dl className="mb-6 grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border lg:grid-cols-4">
        <Resumo rotulo="MRR atual" valor={formatarMoeda(mrr)} detalhe="todas as ativas" />
        <Resumo
          rotulo="Recebido no mês"
          valor={formatarMoeda(cobrancas.recebido)}
          detalhe={previstoNoMes > 0 ? `${Math.round((cobrancas.recebido / previstoNoMes) * 100)}% de ${formatarMoeda(previstoNoMes)}` : "nada previsto"}
          tom="positivo"
        />
        <Resumo
          rotulo="Em atraso"
          valor={formatarMoeda(cobrancas.emAtraso)}
          detalhe={`${cobrancas.quantidadeAtrasadas} mensalidade(s)`}
          tom={cobrancas.quantidadeAtrasadas > 0 ? "atraso" : undefined}
        />
        <Resumo rotulo="A vencer no mês" valor={formatarMoeda(cobrancas.aVencer)} detalhe="ainda dentro do prazo" />
      </dl>

      <SaudeRecorrente saude={saude} />

      <Filtros
        selects={[
          {
            parametro: "status",
            rotulo: "Status",
            valor: status,
            opcoes: Object.entries(ROTULO_STATUS_MENSALIDADE).map(([valor, rotulo]) => ({ valor, rotulo })),
          },
          {
            parametro: "cliente",
            rotulo: "Cliente",
            valor: clienteId,
            opcoes: clientes.map((c) => ({ valor: c.id, rotulo: c.empresa ?? c.nome })),
          },
        ]}
      />

      {ordenadas.length === 0 ? (
        <EstadoVazio titulo="Nenhuma mensalidade encontrada" />
      ) : (
        <TabelaMensalidades mensalidades={ordenadas} opcoes={opcoes} />
      )}
    </>
  );
}

function Resumo({
  rotulo,
  valor,
  detalhe,
  tom,
}: {
  rotulo: string;
  valor: string;
  detalhe: string;
  tom?: "positivo" | "atraso";
}) {
  return (
    <div className="bg-card px-4 py-3">
      <dt className="text-xs text-muted-foreground">{rotulo}</dt>
      <dd className={`mt-1 text-xl font-semibold tabular-nums ${tom === "atraso" ? "text-destructive" : tom === "positivo" ? "text-positivo" : ""}`}>{valor}</dd>
      <dd className="text-xs text-muted-foreground tabular-nums">{detalhe}</dd>
    </div>
  );
}
