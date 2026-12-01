import { PlusIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { PageHeader } from "@/components/page-header";
import { FormTarefa } from "@/components/tarefas/form-tarefa";
import { ListaTarefas } from "@/components/tarefas/lista-tarefas";
import { Button } from "@/components/ui/button";
import { type TarefaListada, listarOpcoesDeClientes, listarOportunidades, listarTarefas } from "@/lib/data";
import { hoje, paraISO } from "@/lib/datas";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Tarefas" };

export default async function TarefasPage() {
  const [pendentes, concluidas, clientes, oportunidades] = await Promise.all([
    listarTarefas({ situacao: "pendentes" }),
    listarTarefas({ situacao: "concluidas" }),
    listarOpcoesDeClientes(),
    listarOportunidades({ apenasRecentes: true }),
  ]);
  // Regra de ouro do funil: negócio aberto sempre com uma próxima ação marcada.
  const semProximoPasso = oportunidades.filter((o) => o.fechadaEm === null && !o.proximoPasso).length;
  const hojeISO = paraISO(hoje());
  const opcoes = { clientes };

  // Separa pelo prazo: o que está atrasado aparece primeiro, em destaque.
  const grupo = (filtro: (t: TarefaListada) => boolean) => pendentes.filter(filtro);
  const atrasadas = grupo((t) => t.diasParaVencer < 0);
  const deHoje = grupo((t) => t.diasParaVencer === 0);
  const proximas = grupo((t) => t.diasParaVencer > 0 && t.diasParaVencer <= 7);
  const depois = grupo((t) => t.diasParaVencer > 7);

  return (
    <>
      <PageHeader
        titulo="Tarefas"
        descricao={
          <>
            {pendentes.length} pendente(s).{" "}
            {semProximoPasso > 0 ? (
              <Link href="/funil" className="text-atencao hover:underline">
                {semProximoPasso} negócio(s) no funil sem próximo passo.
              </Link>
            ) : (
              "Todo negócio do funil tem um próximo passo marcado. 👏"
            )}
          </>
        }
        acoes={
          <FormTarefa
            {...opcoes}
            hojeISO={hojeISO}
            gatilho={
              <Button>
                <PlusIcon /> Nova tarefa
              </Button>
            }
          />
        }
      />

      <div className="grid gap-4 lg:grid-cols-2">
        {atrasadas.length > 0 && (
          <Grupo titulo="Atrasadas" quantidade={atrasadas.length} tom="atrasada">
            <ListaTarefas tarefas={atrasadas} opcoes={opcoes} hojeISO={hojeISO} />
          </Grupo>
        )}
        <Grupo titulo="Hoje" quantidade={deHoje.length} tom="hoje">
          <ListaTarefas tarefas={deHoje} opcoes={opcoes} hojeISO={hojeISO} vazio="Nada para hoje. 🎉" />
        </Grupo>
        <Grupo titulo="Próximos 7 dias" quantidade={proximas.length}>
          <ListaTarefas tarefas={proximas} opcoes={opcoes} hojeISO={hojeISO} vazio="Semana livre por enquanto." />
        </Grupo>
        {depois.length > 0 && (
          <Grupo titulo="Mais adiante" quantidade={depois.length}>
            <ListaTarefas tarefas={depois} opcoes={opcoes} hojeISO={hojeISO} />
          </Grupo>
        )}
        <Grupo titulo="Concluídas nos últimos 7 dias" quantidade={concluidas.length}>
          <ListaTarefas tarefas={concluidas} opcoes={opcoes} hojeISO={hojeISO} vazio="Nada concluído ainda nesta semana." />
        </Grupo>
      </div>
    </>
  );
}

function Grupo({
  titulo,
  quantidade,
  tom,
  children,
}: {
  titulo: string;
  quantidade: number;
  tom?: "atrasada" | "hoje";
  children: ReactNode;
}) {
  return (
    <section
      className={cn(
        "rounded-xl border bg-card px-4 pt-3 pb-1",
        tom === "atrasada" && "border-destructive/30",
        tom === "hoje" && "border-marca/40",
      )}
    >
      <h2 className="flex items-center gap-2 text-sm font-semibold">
        {titulo}
        <span
          className={cn(
            "rounded-full px-2 py-0.5 text-xs tabular-nums",
            tom === "atrasada" ? "bg-destructive/15 text-destructive" : tom === "hoje" ? "bg-marca/15 text-marca-suave" : "bg-muted text-muted-foreground",
          )}
        >
          {quantidade}
        </span>
      </h2>
      {children}
    </section>
  );
}
