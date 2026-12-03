import {
  ArrowDownRightIcon,
  ArrowRightIcon,
  ArrowUpRightIcon,
  BanknoteIcon,
  CalendarClockIcon,
  HandCoinsIcon,
  RepeatIcon,
  TrendingUpIcon,
  UsersIcon,
  PinIcon,
} from "lucide-react";
import Link from "next/link";
import { BarrasPorServico } from "@/components/dashboard/barras-por-servico";
import { CardMetrica } from "@/components/dashboard/card-metrica";
import { GraficoMRR } from "@/components/dashboard/grafico-mrr";
import { ResumoFunilBarras } from "@/components/dashboard/resumo-funil";
import { Sparkline } from "@/components/dashboard/sparkline";
import { DIAS_ALERTA } from "@/components/mensalidades/tabela-mensalidades";
import { PageHeader } from "@/components/page-header";
import { ListaTarefas } from "@/components/tarefas/lista-tarefas";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FormVenda } from "@/components/vendas/form-venda";
import { nomeDoUsuario } from "@/lib/auth/sessao";
import { listarAnotacoes, listarOpcoesDeClientes, listarOpcoesDeServicos, resumoGeral, tarefasDeHoje } from "@/lib/data";
import { diferencaEmDias, formatarData, formatarMesCurto, hoje, paraISO } from "@/lib/datas";
import { formatarMoeda } from "@/lib/dinheiro";
import { cn } from "@/lib/utils";

export default async function VisaoGeralPage() {
  // Uma chamada traz os números: é a mesma função que o assistente vai usar.
  const [resumo, tarefasHoje, clientes, servicos, lembretes] = await Promise.all([
    resumoGeral(),
    tarefasDeHoje(),
    listarOpcoesDeClientes(),
    listarOpcoesDeServicos(),
    listarAnotacoes({ tipo: "lembrete" }),
  ]);
  const atrasadas = tarefasHoje.filter((t) => t.diasParaVencer < 0).length;
  const { faturamento } = resumo;
  const dataDeHoje = hoje();
  const mesAtual = formatarMesCurto(dataDeHoje);
  const primeiroNome = nomeDoUsuario().split(" ")[0];

  return (
    <>
      <PageHeader
        titulo={`${saudacao()}, ${primeiroNome}`}
        descricao={`Aqui está o resumo da GCF Tech · ${formatarData(dataDeHoje)}`}
        acoes={
          <FormVenda
            clientes={clientes}
            servicos={servicos}
            gatilho={
              <Button>
                <HandCoinsIcon /> Registrar venda
              </Button>
            }
          />
        }
      />

      {lembretes.length > 0 && <FaixaLembretes lembretes={lembretes} />}

      <div className="mb-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <CardMetrica
          destaque
          titulo="MRR · receita recorrente"
          icone={RepeatIcon}
          valor={formatarMoeda(resumo.mrr)}
          detalhe={<Variacao centavos={resumo.variacaoMRR} />}
          grafico={<Sparkline valores={resumo.historicoMRR.map((p) => p.mrr)} />}
        />
        <CardMetrica
          titulo={`Receita prevista · ${mesAtual}`}
          icone={BanknoteIcon}
          valor={formatarMoeda(faturamento.total)}
          detalhe={
            <>
              <span className="text-positivo">{formatarMoeda(resumo.cobrancas.recebido)} recebido</span>
              {resumo.cobrancas.quantidadeAtrasadas > 0 && (
                <Link href="/mensalidades" className="text-destructive hover:underline">
                  {" "}· {formatarMoeda(resumo.cobrancas.emAtraso)} em atraso
                </Link>
              )}
              <span className="block">
                {formatarMoeda(faturamento.recorrente)} recorrente + {formatarMoeda(faturamento.projetos)} em projetos
              </span>
            </>
          }
        />
        <CardMetrica
          titulo="Clientes ativos"
          icone={UsersIcon}
          valor={resumo.clientesAtivos}
          detalhe={
            <>
              {resumo.clientesNovosNoMes > 0 && (
                <span className="font-medium text-positivo">+{resumo.clientesNovosNoMes} este mês · </span>
              )}
              {resumo.clientesPagantes} com mensalidade
            </>
          }
        />
        <CardMetrica
          titulo="Ticket médio"
          icone={TrendingUpIcon}
          valor={formatarMoeda(resumo.ticketMedio)}
          detalhe={`por cliente/mês · ARR ${formatarMoeda(resumo.arr)}`}
        />
      </div>

      <div className="mb-4 grid gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Evolução do MRR</CardTitle>
            <CardDescription>Receita recorrente nos últimos 12 meses</CardDescription>
            {resumo.crescimentoAnual !== null && (
              <CardAction>
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium tabular-nums",
                    resumo.crescimentoAnual >= 0 ? "bg-positivo/12 text-positivo" : "bg-destructive/12 text-destructive",
                  )}
                >
                  {resumo.crescimentoAnual >= 0 ? <ArrowUpRightIcon className="size-3.5" /> : <ArrowDownRightIcon className="size-3.5" />}
                  {resumo.crescimentoAnual >= 0 ? "+" : ""}
                  {resumo.crescimentoAnual.toFixed(0)}% em 12 meses
                </span>
              </CardAction>
            )}
          </CardHeader>
          <CardContent>
            <GraficoMRR dados={resumo.historicoMRR} />
            {/* Versão em tabela: acessível a leitores de tela e útil para conferir números. */}
            <details className="mt-3 text-xs">
              <summary className="cursor-pointer text-muted-foreground hover:text-foreground">Ver dados</summary>
              <table className="mt-2 w-full tabular-nums">
                <tbody>
                  {resumo.historicoMRR.map((p) => (
                    <tr key={p.mes} className="border-b last:border-0">
                      <td className="py-1 text-muted-foreground">{p.rotulo}</td>
                      <td className="py-1 text-right">{formatarMoeda(p.mrr)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>De onde vem o MRR</CardTitle>
            <CardDescription>Receita recorrente por serviço</CardDescription>
          </CardHeader>
          <CardContent>
            <BarrasPorServico itens={resumo.mrrPorServico} />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Funil de vendas</CardTitle>
            <CardDescription>
              Previsão: {formatarMoeda(resumo.funil.previsao.valor)}
              {resumo.funil.previsao.valorMensal > 0 && ` + ${formatarMoeda(resumo.funil.previsao.valorMensal)}/mês`}
            </CardDescription>
            <CardAction>
              <LinkVerTodos href="/funil">Abrir</LinkVerTodos>
            </CardAction>
          </CardHeader>
          <CardContent className="flex flex-1 flex-col">
            <ResumoFunilBarras resumo={resumo.funil} />
            <div className="mt-auto grid grid-cols-2 gap-3 border-t pt-4 text-sm">
              <div>
                <p className="text-xs text-muted-foreground">Ganhos no mês</p>
                <p className="font-medium tabular-nums">
                  {resumo.funil.ganhasNoMes.quantidade} · {formatarMoeda(resumo.funil.ganhasNoMes.valor)}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Conversão (90 dias)</p>
                <p className="font-medium tabular-nums">
                  {resumo.funil.ultimos90Dias.taxaConversao === null
                    ? "—"
                    : `${Math.round(resumo.funil.ultimos90Dias.taxaConversao * 100)}%`}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Suas tarefas de hoje</CardTitle>
            <CardDescription>
              {tarefasHoje.length === 0
                ? "Tudo em dia"
                : `${tarefasHoje.length} para fazer${atrasadas > 0 ? ` · ${atrasadas} atrasada(s)` : ""}`}
            </CardDescription>
            <CardAction>
              <LinkVerTodos href="/tarefas">Ver todas</LinkVerTodos>
            </CardAction>
          </CardHeader>
          <CardContent>
            <ListaTarefas
              tarefas={tarefasHoje}
              opcoes={{ clientes }}
              hojeISO={paraISO(dataDeHoje)}
              vazio="Nada para hoje. 🎉"
            />
          </CardContent>
        </Card>

        <Card className="lg:col-span-2 xl:col-span-1">
          <CardHeader>
            <CardTitle>Próximos vencimentos</CardTitle>
            <CardDescription>Mensalidades dos próximos 30 dias</CardDescription>
            <CardAction>
              <LinkVerTodos href="/mensalidades">Ver todas</LinkVerTodos>
            </CardAction>
          </CardHeader>
          <CardContent>
            {resumo.proximosVencimentos.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">Nada vence nos próximos 30 dias.</p>
            ) : (
              <ul className="divide-y">
                {resumo.proximosVencimentos.slice(0, 6).map((m) => {
                  const urgente = m.diasParaVencer! <= DIAS_ALERTA;
                  return (
                    <li key={m.id} className="flex items-center justify-between gap-3 py-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className={cn(
                            "grid size-9 shrink-0 place-items-center rounded-lg",
                            urgente ? "bg-atencao/15 text-atencao" : "bg-muted text-muted-foreground",
                          )}
                        >
                          <CalendarClockIcon className="size-4" />
                        </span>
                        <div className="min-w-0">
                          <Link href={`/clientes/${m.cliente.id}`} className="block truncate text-sm font-medium hover:underline">
                            {m.cliente.empresa ?? m.cliente.nome}
                          </Link>
                          <p className="truncate text-xs text-muted-foreground">{m.descricao}</p>
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-sm font-medium tabular-nums">{formatarMoeda(m.valorMensal)}</p>
                        <p className={cn("text-xs tabular-nums", urgente ? "font-medium text-atencao" : "text-muted-foreground")}>
                          {m.diasParaVencer === 0 ? "vence hoje" : `${formatarData(m.proximoVencimento)} · ${m.diasParaVencer}d`}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Projetos em andamento</CardTitle>
            <CardDescription>
              {resumo.projetosEmAndamento} projeto(s) · {formatarMoeda(resumo.valorEmAndamento)} a receber na entrega
            </CardDescription>
            <CardAction>
              <LinkVerTodos href="/projetos?visao=kanban">Kanban</LinkVerTodos>
            </CardAction>
          </CardHeader>
          <CardContent>
            {resumo.projetosAtivos.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">Nenhum projeto em andamento.</p>
            ) : (
              <ul className="divide-y">
                {resumo.projetosAtivos.map((p) => {
                  const dias = p.dataInicio ? diferencaEmDias(p.dataInicio, dataDeHoje) : null;
                  return (
                    <li key={p.id} className="flex items-center gap-3 py-3">
                      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-marca/10 font-heading text-xs font-semibold text-marca-suave">
                        {(p.cliente.empresa ?? p.cliente.nome).slice(0, 2).toUpperCase()}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{p.servico.nome}</p>
                        <Link href={`/clientes/${p.cliente.id}`} className="block truncate text-xs text-muted-foreground hover:underline">
                          {p.cliente.empresa ?? p.cliente.nome}
                        </Link>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-sm font-medium tabular-nums">{formatarMoeda(p.valor)}</p>
                        {dias !== null && (
                          <p className="text-xs text-muted-foreground tabular-nums">
                            {dias === 0 ? "começou hoje" : `há ${dias} dia${dias === 1 ? "" : "s"}`}
                          </p>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      {faturamento.projetosEntregues.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Projetos entregues em {mesAtual}</CardTitle>
            <CardDescription>Entram na receita do mês</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="divide-y">
              {faturamento.projetosEntregues.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <span className="min-w-0 truncate">
                    <span className="font-medium">{p.titulo}</span>
                    <span className="text-muted-foreground"> · {p.cliente.empresa ?? p.cliente.nome}</span>
                  </span>
                  <span className="shrink-0 tabular-nums">{formatarMoeda(p.valor)}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
      </div>
    </>
  );
}

/** Bom dia / boa tarde / boa noite, no horário de Brasília. */
function saudacao() {
  const hora = Number(
    new Intl.DateTimeFormat("pt-BR", { hour: "numeric", hourCycle: "h23", timeZone: "America/Sao_Paulo" }).format(new Date()),
  );
  if (hora < 12) return "Bom dia";
  if (hora < 18) return "Boa tarde";
  return "Boa noite";
}

/** Lembretes anotados (ex.: pelo celular), no topo para não esquecer. */
function FaixaLembretes({ lembretes }: { lembretes: { id: string; texto: string; projeto: { titulo: string } | null }[] }) {
  const MOSTRAR = 3;
  return (
    <Link
      href="/anotacoes"
      className="mb-4 flex items-start gap-3 rounded-xl border border-marca/30 bg-marca/5 px-4 py-3 transition-colors hover:bg-marca/10"
    >
      <PinIcon className="mt-0.5 size-4 shrink-0 text-marca-suave" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">
          {lembretes.length === 1 ? "1 lembrete anotado" : `${lembretes.length} lembretes anotados`}
        </p>
        <ul className="mt-1 space-y-0.5 text-sm text-muted-foreground">
          {lembretes.slice(0, MOSTRAR).map((l) => (
            <li key={l.id} className="truncate">
              • {l.texto.split("\n")[0]}
              {l.projeto && <span className="text-foreground/60"> · {l.projeto.titulo}</span>}
            </li>
          ))}
          {lembretes.length > MOSTRAR && <li>e mais {lembretes.length - MOSTRAR}…</li>}
        </ul>
      </div>
      <span className="shrink-0 text-xs font-medium text-marca-suave">Ver anotações</span>
    </Link>
  );
}

function LinkVerTodos({ href, children }: { href: string; children: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
      {children} <ArrowRightIcon className="size-3.5" />
    </Link>
  );
}

function Variacao({ centavos }: { centavos: number }) {
  if (centavos === 0) return <>igual ao mês anterior</>;
  const subiu = centavos > 0;
  const Icone = subiu ? ArrowUpRightIcon : ArrowDownRightIcon;
  return (
    <span className={cn("inline-flex items-center gap-0.5 font-medium", subiu ? "text-positivo" : "text-destructive")}>
      <Icone className="size-3.5" aria-hidden />
      {subiu ? "+" : "−"}
      {formatarMoeda(Math.abs(centavos))} vs. mês anterior
    </span>
  );
}
