import { LightbulbIcon, PinIcon } from "lucide-react";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AnotacaoRapida } from "@/components/anotacoes/form-anotacao";
import { ListaAnotacoes } from "@/components/anotacoes/lista-anotacoes";
import { PageHeader } from "@/components/page-header";
import { listarAnotacoes, listarOpcoesDeProjetos } from "@/lib/data";

export const metadata: Metadata = { title: "Anotações" };

export default async function AnotacoesPage() {
  const [lembretes, ideias, concluidas, projetos] = await Promise.all([
    listarAnotacoes({ tipo: "lembrete" }),
    listarAnotacoes({ tipo: "ideia" }),
    listarAnotacoes({ situacao: "concluidas" }),
    listarOpcoesDeProjetos(),
  ]);
  const opcoes = { projetos };

  return (
    <>
      <PageHeader
        titulo="Anotações"
        descricao="Lembrou de algo na rua? Anota aqui pelo celular e resolve quando voltar."
      />

      <section className="mb-4 rounded-xl border border-marca/30 bg-card p-4">
        <AnotacaoRapida {...opcoes} />
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Grupo titulo="Lembretes" icone={<PinIcon className="size-4 text-marca-suave" />} quantidade={lembretes.length}>
          <ListaAnotacoes anotacoes={lembretes} opcoes={opcoes} vazio="Nenhum lembrete pendente. 🎉" />
        </Grupo>
        <Grupo titulo="Ideias" icone={<LightbulbIcon className="size-4 text-atencao" />} quantidade={ideias.length}>
          <ListaAnotacoes anotacoes={ideias} opcoes={opcoes} vazio="Nenhuma ideia guardada ainda." />
        </Grupo>
      </div>

      {concluidas.length > 0 && (
        <details className="mt-4 rounded-xl border bg-card px-4 py-3">
          <summary className="cursor-pointer text-sm font-semibold">
            Feitas e arquivadas nos últimos 30 dias{" "}
            <span className="ml-1 rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground tabular-nums">
              {concluidas.length}
            </span>
          </summary>
          <ListaAnotacoes anotacoes={concluidas} opcoes={opcoes} mostrarTipo />
        </details>
      )}
    </>
  );
}

function Grupo({
  titulo,
  icone,
  quantidade,
  children,
}: {
  titulo: string;
  icone: ReactNode;
  quantidade: number;
  children: ReactNode;
}) {
  // min-w-0: sem isso, um texto longo alarga a coluna além da tela do celular.
  return (
    <section className="min-w-0 rounded-xl border bg-card px-4 pt-3 pb-1">
      <h2 className="flex items-center gap-2 text-sm font-semibold">
        {icone}
        {titulo}
        <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground tabular-nums">{quantidade}</span>
      </h2>
      {children}
    </section>
  );
}
