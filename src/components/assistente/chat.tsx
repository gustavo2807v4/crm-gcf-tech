"use client";

import { ArrowUpIcon, DatabaseIcon, RotateCcwIcon, SparklesIcon } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { type FormEvent, useEffect, useRef, useState, useTransition } from "react";
import Markdown from "react-markdown";
import { perguntarAction } from "@/app/(painel)/assistente/actions";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

type Mensagem = { papel: "usuario" | "assistente"; texto: string; ferramentas?: string[]; erro?: boolean };

const SUGESTOES = [
  "Como está o negócio este mês?",
  "Quem está com mensalidade atrasada?",
  "O que está parado no funil?",
  "Quais são minhas tarefas de hoje?",
  "Qual serviço traz mais receita recorrente?",
  "Por que estou perdendo vendas?",
];

/** Nome amigável das consultas que o assistente fez (aparece embaixo da resposta). */
const NOME_FERRAMENTA: Record<string, string> = {
  resumo_geral: "resumo geral",
  listar_clientes: "clientes",
  ver_cliente: "ficha do cliente",
  listar_servicos: "serviços",
  listar_projetos: "projetos",
  listar_mensalidades: "mensalidades",
  calcular_mrr: "MRR",
  historico_mrr: "histórico do MRR",
  faturamento_do_mes: "faturamento",
  listar_oportunidades: "funil",
  resumo_funil: "resumo do funil",
  listar_atividades: "linha do tempo",
  listar_tarefas: "tarefas",
  listar_anotacoes: "anotações",
  resumo_cobrancas: "cobranças",
  saude_recorrente: "churn e LTV",
  proximos_vencimentos: "vencimentos",
};

export function Chat() {
  const [mensagens, setMensagens] = useState<Mensagem[]>([]);
  const [texto, setTexto] = useState("");
  const [pensando, iniciar] = useTransition();
  const fim = useRef<HTMLDivElement>(null);
  // Vindo do Ctrl+K ("Perguntar ao assistente: ..."), a pergunta chega em ?q=
  const perguntaInicial = useSearchParams().get("q");
  const jaPerguntou = useRef(false);

  function perguntar(pergunta: string) {
    const limpa = pergunta.trim();
    if (!limpa || pensando) return;
    // Só texto de usuário/assistente vai para o servidor (erros ficam só na tela).
    const historico = [...mensagens.filter((m) => !m.erro), { papel: "usuario" as const, texto: limpa }];
    setMensagens((atual) => [...atual, { papel: "usuario", texto: limpa }]);
    setTexto("");
    iniciar(async () => {
      const resultado = await perguntarAction(historico.map(({ papel, texto }) => ({ papel, texto })));
      setMensagens((atual) => [
        ...atual,
        resultado.ok
          ? { papel: "assistente", texto: resultado.resposta.texto, ferramentas: resultado.resposta.ferramentas }
          : { papel: "assistente", texto: resultado.erro, erro: true },
      ]);
    });
  }

  useEffect(() => {
    if (perguntaInicial && !jaPerguntou.current) {
      jaPerguntou.current = true;
      perguntar(perguntaInicial);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [perguntaInicial]);

  // Rola até a última mensagem.
  // Chaves de propósito: o efeito não pode devolver nada (no Chrome novo, scrollIntoView devolve uma Promise).
  useEffect(() => {
    fim.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [mensagens, pensando]);

  function aoEnviar(evento: FormEvent) {
    evento.preventDefault();
    perguntar(texto);
  }

  return (
    <div className="flex min-h-[calc(100svh-12rem)] flex-col">
      {mensagens.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center py-10 text-center">
          <span className="mb-4 grid size-14 place-items-center rounded-2xl bg-gradient-to-br from-marca to-marca-suave text-white shadow-lg shadow-marca/20">
            <SparklesIcon className="size-7" />
          </span>
          <h2 className="text-xl font-semibold">Pergunte qualquer coisa sobre o negócio</h2>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">
            O assistente consulta os dados do CRM em tempo real: clientes, funil, mensalidades, tarefas e métricas.
          </p>
          <div className="mt-6 flex max-w-2xl flex-wrap justify-center gap-2">
            {SUGESTOES.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => perguntar(s)}
                className="rounded-full border bg-card px-3.5 py-1.5 text-sm text-muted-foreground transition-colors hover:border-marca/50 hover:text-foreground"
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="mx-auto w-full max-w-3xl flex-1 space-y-5 pb-6">
          {mensagens.map((m, i) => (
            <Balao key={i} mensagem={m} />
          ))}
          {pensando && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <SparklesIcon className="size-4 animate-pulse text-marca-suave" /> Consultando os dados…
            </div>
          )}
          <div ref={fim} />
        </div>
      )}

      <form onSubmit={aoEnviar} className="sticky bottom-0 mx-auto w-full max-w-3xl bg-background/80 pt-2 pb-4 backdrop-blur">
        <div className="relative rounded-2xl border bg-card shadow-sm focus-within:border-marca/50">
          <Textarea
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            onKeyDown={(e) => {
              // Enter envia; Shift+Enter quebra a linha.
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                perguntar(texto);
              }
            }}
            placeholder="Ex.: quanto entrou de mensalidade este mês?"
            aria-label="Pergunta para o assistente"
            rows={2}
            className="resize-none border-0 bg-transparent pr-14 shadow-none focus-visible:ring-0"
          />
          <Button
            type="submit"
            size="icon"
            disabled={pensando || !texto.trim()}
            className="absolute right-2.5 bottom-2.5 rounded-full"
            aria-label="Enviar pergunta"
          >
            <ArrowUpIcon />
          </Button>
        </div>
        <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
          <span>O assistente só consulta: não altera nenhum dado.</span>
          {mensagens.length > 0 && (
            <button type="button" onClick={() => setMensagens([])} className="flex items-center gap-1 hover:text-foreground">
              <RotateCcwIcon className="size-3" /> Nova conversa
            </button>
          )}
        </div>
      </form>
    </div>
  );
}

function Balao({ mensagem: m }: { mensagem: Mensagem }) {
  if (m.papel === "usuario") {
    return (
      <div className="flex justify-end">
        <p className="max-w-[85%] rounded-2xl rounded-br-md bg-marca px-4 py-2.5 text-sm whitespace-pre-line text-white">{m.texto}</p>
      </div>
    );
  }
  return (
    <div className="flex gap-3">
      <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-marca/15 text-marca-suave">
        <SparklesIcon className="size-4" />
      </span>
      <div className="min-w-0 flex-1">
        <div
          className={cn(
            "rounded-2xl rounded-tl-md border bg-card px-4 py-3 text-sm leading-relaxed",
            // Estilo do markdown da resposta (negrito, listas, parágrafos).
            "[&_li]:ml-4 [&_ol]:list-decimal [&_p+p]:mt-2 [&_p+ul]:mt-2 [&_strong]:font-semibold [&_ul]:list-disc [&_ul+p]:mt-2",
            m.erro && "border-destructive/40 text-destructive",
          )}
        >
          <Markdown>{m.texto}</Markdown>
        </div>
        {m.ferramentas && m.ferramentas.length > 0 && (
          <p className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
            <DatabaseIcon className="size-3" /> Consultou:
            {[...new Set(m.ferramentas)].map((f) => (
              <span key={f} className="rounded bg-muted px-1.5 py-0.5">
                {NOME_FERRAMENTA[f] ?? f}
              </span>
            ))}
          </p>
        )}
      </div>
    </div>
  );
}
