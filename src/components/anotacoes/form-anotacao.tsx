"use client";

import { LightbulbIcon, PinIcon } from "lucide-react";
import { type KeyboardEvent, type ReactNode, useRef, useState } from "react";
import { salvarAnotacao } from "@/app/(painel)/anotacoes/actions";
import { SelectCampo } from "@/components/form/select-campo";
import { useFormulario } from "@/components/form/use-formulario";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import type { Anotacao } from "@/generated/prisma/client";
import { cn } from "@/lib/utils";

export type OpcoesAnotacao = {
  projetos: { id: string; titulo: string; cliente: string }[];
};
type Tipo = "lembrete" | "ideia";

export const TIPOS: Record<Tipo, { rotulo: string; icone: typeof PinIcon; dica: string }> = {
  lembrete: { rotulo: "Lembrete", icone: PinIcon, dica: "Ex.: arrumar o rodapé do site da Maria" },
  ideia: { rotulo: "Ideia", icone: LightbulbIcon, dica: "Ex.: oferecer cardápio digital para restaurantes" },
};

/**
 * Campos da anotação. Usado no topo da página (anotação rápida, fica aberto)
 * e no diálogo de edição.
 */
function CamposAnotacao({
  anotacao,
  projetos,
  aoSalvar,
  compacto,
}: OpcoesAnotacao & { anotacao?: Anotacao; aoSalvar?: () => void; compacto?: boolean }) {
  const [tipo, setTipo] = useState<Tipo>(anotacao?.tipo ?? "lembrete");
  const texto = useRef<HTMLTextAreaElement>(null);
  const formulario = useRef<HTMLFormElement>(null);
  const acao = salvarAnotacao.bind(null, anotacao?.id ?? null);
  const { onSubmit, enviando, erros } = useFormulario(acao, () => {
    // Na anotação rápida, limpa o texto e deixa pronto para a próxima.
    if (!anotacao && texto.current) texto.current.value = "";
    aoSalvar?.();
  });

  // Ctrl+Enter (ou Cmd+Enter) salva, sem tirar a mão do teclado.
  function atalho(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      formulario.current?.requestSubmit();
    }
  }

  return (
    <form ref={formulario} onSubmit={onSubmit} className="grid gap-3" noValidate>
      <input type="hidden" name="tipo" value={tipo} />
      <div className="flex gap-2" role="radiogroup" aria-label="Tipo de anotação">
        {(Object.keys(TIPOS) as Tipo[]).map((t) => {
          const { rotulo, icone: Icone } = TIPOS[t];
          const ativo = tipo === t;
          return (
            <Button
              key={t}
              type="button"
              role="radio"
              aria-checked={ativo}
              variant={ativo ? "default" : "outline"}
              size="sm"
              onClick={() => setTipo(t)}
            >
              <Icone /> {rotulo}
            </Button>
          );
        })}
      </div>
      <div>
        <Textarea
          ref={texto}
          name="texto"
          aria-label="Texto da anotação"
          aria-invalid={erros.texto ? true : undefined}
          defaultValue={anotacao?.texto}
          placeholder={TIPOS[tipo].dica}
          onKeyDown={atalho}
          className={cn("resize-y text-base md:text-sm", compacto ? "min-h-20" : "min-h-28")}
          autoFocus={!!anotacao}
        />
        {erros.texto && <p className="mt-1 text-xs text-destructive">{erros.texto}</p>}
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="sm:w-72">
          <SelectCampo
            nome="projetoId"
            opcional
            rotuloNenhum="Sem projeto"
            placeholder="Projeto (opcional)"
            opcoes={projetos.map((p) => ({ valor: p.id, rotulo: `${p.titulo} · ${p.cliente}` }))}
            valorInicial={anotacao?.projetoId}
          />
        </div>
        <Button type="submit" disabled={enviando} className="sm:ml-auto">
          {enviando ? "Salvando…" : anotacao ? "Salvar" : "Anotar"}
        </Button>
      </div>
      {!anotacao && (
        <p className="hidden text-xs text-muted-foreground md:block">Dica: Ctrl+Enter salva.</p>
      )}
    </form>
  );
}

/** Anotação rápida, sempre aberta no topo da página. */
export function AnotacaoRapida(props: OpcoesAnotacao) {
  return <CamposAnotacao {...props} compacto />;
}

/** Diálogo de edição. */
export function EditarAnotacao({
  anotacao,
  gatilho,
  ...opcoes
}: OpcoesAnotacao & { anotacao: Anotacao; gatilho: ReactNode }) {
  const [aberto, setAberto] = useState(false);
  return (
    <Dialog open={aberto} onOpenChange={setAberto}>
      <DialogTrigger asChild>{gatilho}</DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Editar anotação</DialogTitle>
          <DialogDescription>Mude o texto, o tipo ou o projeto.</DialogDescription>
        </DialogHeader>
        {aberto && <CamposAnotacao {...opcoes} anotacao={anotacao} aoSalvar={() => setAberto(false)} />}
      </DialogContent>
    </Dialog>
  );
}
