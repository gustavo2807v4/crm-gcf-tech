import { BotIcon, ChartNoAxesCombinedIcon, HandshakeIcon, TerminalIcon } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import { connection } from "next/server";
import { Suspense } from "react";
import { FormLogin } from "@/components/auth/form-login";
import { acessoConfigurado } from "@/lib/auth/sessao";

export const metadata: Metadata = { title: "Entrar" };

const DESTAQUES = [
  { icone: HandshakeIcon, titulo: "Clientes e vendas", texto: "Do primeiro contato à venda fechada." },
  { icone: ChartNoAxesCombinedIcon, titulo: "Receita recorrente", texto: "MRR, vencimentos e faturamento do mês." },
  { icone: BotIcon, titulo: "Assistente com IA", texto: "Pergunte e ele responde com os dados do CRM." },
];

/** Sempre escura (classe "dark"): é a cara da marca e o logo é claro. */
export default function LoginPage() {
  return (
    <div className="dark grid min-h-svh bg-background text-foreground lg:grid-cols-[1.1fr_1fr]">
      {/* Lado da marca (some no celular) */}
      <aside className="relative hidden overflow-hidden border-r bg-sidebar p-12 lg:flex lg:flex-col">
        {/* Grade e brilho decorativos */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:linear-gradient(var(--sidebar-foreground)_1px,transparent_1px),linear-gradient(90deg,var(--sidebar-foreground)_1px,transparent_1px)] [background-size:48px_48px] [mask-image:radial-gradient(ellipse_at_30%_40%,black,transparent_70%)]"
        />
        <div aria-hidden className="pointer-events-none absolute -top-40 -left-24 size-[36rem] rounded-full bg-marca/20 blur-3xl" />

        <Image src="/brand/gcf-tech-logo.png" alt="GCF Tech" width={890} height={372} priority className="relative h-12 w-auto self-start" />

        <div className="relative mt-auto max-w-md">
          <p className="mb-3 text-xs font-semibold tracking-[0.2em] text-marca-suave uppercase">CRM · GCF Tech</p>
          <h1 className="text-4xl leading-tight font-semibold tracking-tight text-balance">
            Seu negócio inteiro <span className="text-marca-suave">num painel só.</span>
          </h1>
          <ul className="mt-10 grid gap-5">
            {DESTAQUES.map(({ icone: Icone, titulo, texto }) => (
              <li key={titulo} className="flex gap-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-lg border border-marca/30 bg-marca/10 text-marca-suave">
                  <Icone className="size-5" />
                </span>
                <span>
                  <span className="block font-medium">{titulo}</span>
                  <span className="text-sm text-muted-foreground">{texto}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative mt-16 text-xs text-muted-foreground">© GCF Tech · Sites, sistemas, IA e automação</p>
      </aside>

      {/* Formulário */}
      <main className="flex items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-sm">
          <Image src="/brand/gcf-tech-logo.png" alt="GCF Tech" width={890} height={372} priority className="mx-auto mb-10 h-12 w-auto lg:hidden" />
          <h2 className="text-2xl font-semibold tracking-tight">Entrar no painel</h2>
          <p className="mt-1.5 mb-8 text-sm text-muted-foreground">Use o e-mail e a senha de acesso.</p>

          {/* O resto da página é estático; só esta parte espera a visita (ver abaixo). */}
          <Suspense>
            <Formulario />
          </Suspense>
        </div>
      </main>
    </div>
  );
}

/**
 * "O acesso já foi configurado?" precisa ser perguntado a cada visita, não
 * uma vez só no build — senão, configurar depois do build não teria efeito.
 * connection() diz ao Next: daqui para baixo, só na hora da requisição.
 */
async function Formulario() {
  await connection();
  if (acessoConfigurado()) return <FormLogin />;

  return (
    <div className="rounded-lg border border-atencao/30 bg-atencao/10 p-4 text-sm">
      <p className="font-medium text-atencao">Acesso ainda não configurado</p>
      <p className="mt-2 text-muted-foreground">No terminal, dentro da pasta do projeto, rode:</p>
      <code className="mt-2 flex items-center gap-2 rounded-md bg-background px-3 py-2 font-mono text-xs">
        <TerminalIcon className="size-3.5 text-muted-foreground" /> npm run criar-acesso
      </code>
      <p className="mt-2 text-muted-foreground">Ele pede seu e-mail, nome e senha. Depois recarregue esta página.</p>
    </div>
  );
}
