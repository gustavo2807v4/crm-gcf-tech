import { ExternalLinkIcon, KeyRoundIcon, ShieldAlertIcon } from "lucide-react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { Chat } from "@/components/assistente/chat";
import { PageHeader } from "@/components/page-header";
import { geminiConfigurado } from "@/lib/assistant/gemini";

export const metadata: Metadata = { title: "Assistente IA" };

export default function AssistentePage() {
  return (
    <>
      <PageHeader titulo="Assistente IA" descricao="Converse com os dados do CRM. Ele consulta, calcula e resume para você." />
      {/* Checar a chave e ler o ?q= da URL só na hora da visita: fica dentro do Suspense. */}
      <Suspense>
        <Conteudo />
      </Suspense>
    </>
  );
}

async function Conteudo() {
  await connection();
  if (!geminiConfigurado()) return <Configurar />;
  return (
    <>
      {process.env.PAINEL_DEMO !== "1" && (
        <p className="mx-auto mb-4 flex max-w-3xl items-start gap-2 rounded-lg border border-atencao/30 bg-atencao/10 px-3 py-2 text-xs text-muted-foreground">
          <ShieldAlertIcon className="mt-0.5 size-3.5 shrink-0 text-atencao" />
          No plano grátis do Gemini, o Google pode usar o que é enviado para melhorar os produtos dele. As respostas incluem
          dados dos seus clientes. Para apresentações, prefira o modo demo (npm run demo).
        </p>
      )}
      <Chat />
    </>
  );
}

function Configurar() {
  return (
    <div className="mx-auto max-w-2xl rounded-xl border bg-card p-6">
      <div className="mb-4 flex items-center gap-3">
        <span className="grid size-10 place-items-center rounded-lg bg-marca/15 text-marca-suave">
          <KeyRoundIcon className="size-5" />
        </span>
        <div>
          <h2 className="font-semibold">Ligue o assistente (grátis, sem cartão)</h2>
          <p className="text-sm text-muted-foreground">Ele usa o Gemini, do Google. Leva 2 minutos.</p>
        </div>
      </div>
      <ol className="ml-5 list-decimal space-y-3 text-sm">
        <li>
          Entre com sua conta Google em{" "}
          <a
            href="https://aistudio.google.com/apikey"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-medium text-marca-suave hover:underline"
          >
            aistudio.google.com/apikey <ExternalLinkIcon className="size-3" />
          </a>{" "}
          e clique em <span className="font-medium">Create API key</span>.
        </li>
        <li>
          Abra o arquivo <code className="rounded bg-muted px-1.5 py-0.5 text-xs">.env</code> na pasta do projeto e adicione a linha:
          <code className="mt-2 block rounded-md bg-muted px-3 py-2 font-mono text-xs">GEMINI_API_KEY=&quot;cole-a-chave-aqui&quot;</code>
        </li>
        <li>Pare o painel (Ctrl+C no terminal) e rode <code className="rounded bg-muted px-1.5 py-0.5 text-xs">npm run dev</code> de novo.</li>
      </ol>
      <p className="mt-5 text-xs text-muted-foreground">
        A chave é um segredo: fica só no <code>.env</code>, que não vai para o Git. No plano grátis os limites são baixos (algumas
        dezenas de perguntas por dia) e o Google pode usar os dados enviados para melhorar os produtos dele.
      </p>
    </div>
  );
}
