"use client";

import {
  BriefcaseIcon,
  FolderKanbanIcon,
  FunnelIcon,
  LayoutDashboardIcon,
  ListTodoIcon,
  LogOutIcon,
  MenuIcon,
  NotebookPenIcon,
  RepeatIcon,
  SearchIcon,
  SparklesIcon,
  UsersIcon,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useState } from "react";
import { sair } from "@/app/login/actions";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { EVENTO_ABRIR_BUSCA } from "./busca-rapida";
import { ThemeToggle } from "./theme-toggle";

const NAVEGACAO = [
  { href: "/", rotulo: "Visão Geral", icone: LayoutDashboardIcon },
  { href: "/assistente", rotulo: "Assistente IA", icone: SparklesIcon },
  { href: "/funil", rotulo: "Funil de vendas", icone: FunnelIcon },
  { href: "/tarefas", rotulo: "Tarefas", icone: ListTodoIcon },
  { href: "/anotacoes", rotulo: "Anotações", icone: NotebookPenIcon },
  { href: "/clientes", rotulo: "Clientes", icone: UsersIcon },
  { href: "/projetos", rotulo: "Projetos", icone: FolderKanbanIcon },
  { href: "/mensalidades", rotulo: "Mensalidades", icone: RepeatIcon },
  { href: "/servicos", rotulo: "Serviços", icone: BriefcaseIcon },
] as const;

type Props = {
  /** Nome de quem está logado (PAINEL_NOME no .env). */
  usuario: string;
  /** Rodando com o banco de demonstração (npm run demo)? */
  demo: boolean;
};

function Marca({ demo }: { demo: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-3 px-2" aria-label="GCF Tech — Visão Geral">
      <Image src="/brand/gcf-tech-logo.png" alt="GCF Tech" width={890} height={372} priority className="h-8 w-auto" />
      {demo && (
        <span className="rounded border border-atencao/40 bg-atencao/15 px-1.5 py-0.5 text-[10px] font-semibold tracking-wider text-atencao">
          DEMO
        </span>
      )}
    </Link>
  );
}

/**
 * usePathname() lê a URL, que em rotas dinâmicas (/clientes/[id]) só existe
 * na hora da requisição. Por isso fica dentro de <Suspense>: o fallback (links
 * sem destaque) vai no HTML estático e o destaque aparece logo em seguida.
 */
function Links({ aoNavegar }: { aoNavegar?: () => void }) {
  return (
    <Suspense fallback={<ListaDeLinks caminho={null} />}>
      <LinksComDestaque aoNavegar={aoNavegar} />
    </Suspense>
  );
}

function LinksComDestaque({ aoNavegar }: { aoNavegar?: () => void }) {
  return <ListaDeLinks caminho={usePathname()} aoNavegar={aoNavegar} />;
}

function ListaDeLinks({ caminho, aoNavegar }: { caminho: string | null; aoNavegar?: () => void }) {
  return (
    <nav className="flex flex-col gap-1">
      <p className="mb-1 px-3 text-[11px] font-semibold tracking-wider text-muted-foreground/70 uppercase">Menu</p>
      {NAVEGACAO.map(({ href, rotulo, icone: Icone }) => {
        // "/" só fica ativo na home; os demais também em subpáginas (/clientes/123).
        const ativo = href === "/" ? caminho === "/" : !!caminho?.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            onClick={aoNavegar}
            aria-current={ativo ? "page" : undefined}
            className={cn(
              "group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-sidebar-foreground/75 transition-colors hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
              ativo && "bg-sidebar-accent font-medium text-sidebar-accent-foreground",
            )}
          >
            {/* Barrinha azul à esquerda do item ativo */}
            {ativo && <span aria-hidden className="absolute inset-y-2 -left-3 w-1 rounded-r-full bg-marca" />}
            <Icone className={cn("size-4.5", ativo ? "text-marca-suave" : "text-sidebar-foreground/60 group-hover:text-sidebar-foreground")} />
            {rotulo}
          </Link>
        );
      })}
    </nav>
  );
}

/** Abre a busca rápida (o mesmo que Ctrl+K), para quem não conhece o atalho. */
function BotaoBusca() {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event(EVENTO_ABRIR_BUSCA))}
      className="flex items-center gap-2 rounded-lg border border-sidebar-border bg-sidebar-accent/40 px-3 py-2 text-sm text-muted-foreground transition-colors hover:text-sidebar-accent-foreground"
    >
      <SearchIcon className="size-4" />
      Buscar…
      <kbd className="ml-auto rounded border border-sidebar-border px-1.5 font-sans text-[10px]">Ctrl K</kbd>
    </button>
  );
}

function Iniciais({ nome }: { nome: string }) {
  const iniciais = nome
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte[0]!.toUpperCase())
    .join("");
  return (
    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-marca to-marca-suave text-xs font-semibold text-white">
      {iniciais || "?"}
    </span>
  );
}

function Usuario({ usuario }: { usuario: string }) {
  return (
    <div className="flex items-center gap-2.5 rounded-xl border border-sidebar-border bg-sidebar-accent/40 p-2.5">
      <Iniciais nome={usuario} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-sidebar-accent-foreground" title={usuario}>{usuario}</p>
        <p className="text-xs text-muted-foreground">GCF Tech</p>
      </div>
      <div className="flex shrink-0">
        <ThemeToggle />
        <form action={sair}>
          <Button type="submit" variant="ghost" size="icon-sm" aria-label="Sair" title="Sair">
            <LogOutIcon />
          </Button>
        </form>
      </div>
    </div>
  );
}

/**
 * Sidebar fixa no desktop. Sempre escura (classe "dark"), nos dois temas:
 * o logo é claro e a sidebar escura é a "moldura" da marca.
 */
export function Sidebar({ usuario, demo }: Props) {
  return (
    <aside className="dark sticky top-0 hidden h-svh w-64 shrink-0 flex-col gap-6 border-r border-sidebar-border bg-sidebar px-3 pt-6 pb-3 text-sidebar-foreground md:flex">
      <Marca demo={demo} />
      <BotaoBusca />
      <Links />
      <div className="mt-auto">
        <Usuario usuario={usuario} />
      </div>
    </aside>
  );
}

/** Barra superior + menu deslizante no celular. */
export function BarraMobile({ usuario, demo }: Props) {
  const [aberto, setAberto] = useState(false);

  return (
    <header className="dark sticky top-0 z-30 flex h-14 items-center justify-between border-b border-sidebar-border bg-sidebar px-3 text-sidebar-foreground md:hidden">
      <Sheet open={aberto} onOpenChange={setAberto}>
        <SheetTrigger asChild>
          <Button variant="ghost" size="icon" aria-label="Abrir menu">
            <MenuIcon />
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="dark w-72 gap-8 border-sidebar-border bg-sidebar px-3 pt-6 pb-3 text-sidebar-foreground">
          <SheetTitle className="sr-only">Navegação</SheetTitle>
          <Marca demo={demo} />
          <Links aoNavegar={() => setAberto(false)} />
          <div className="mt-auto">
            <Usuario usuario={usuario} />
          </div>
        </SheetContent>
      </Sheet>
      <Marca demo={demo} />
      <span className="w-9" aria-hidden />
    </header>
  );
}
