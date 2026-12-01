"use client";

import {
  BriefcaseIcon,
  FolderKanbanIcon,
  FunnelIcon,
  HandshakeIcon,
  LayoutDashboardIcon,
  ListTodoIcon,
  RepeatIcon,
  SparklesIcon,
  UserIcon,
  UsersIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { buscarAction, type ResultadoBusca } from "@/app/(painel)/busca-actions";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from "@/components/ui/command";

const PAGINAS = [
  { href: "/", rotulo: "Visão Geral", icone: LayoutDashboardIcon },
  { href: "/assistente", rotulo: "Assistente IA", icone: SparklesIcon },
  { href: "/funil", rotulo: "Funil de vendas", icone: FunnelIcon },
  { href: "/tarefas", rotulo: "Tarefas", icone: ListTodoIcon },
  { href: "/clientes", rotulo: "Clientes", icone: UsersIcon },
  { href: "/projetos", rotulo: "Projetos", icone: FolderKanbanIcon },
  { href: "/mensalidades", rotulo: "Mensalidades", icone: RepeatIcon },
  { href: "/servicos", rotulo: "Serviços", icone: BriefcaseIcon },
];

/** Outros componentes (ex.: o botão da sidebar) abrem a busca disparando este evento. */
export const EVENTO_ABRIR_BUSCA = "gcf:abrir-busca";

/**
 * Busca rápida (Ctrl+K / ⌘K): páginas, clientes, negócios do funil — ou
 * mandar a pergunta direto para o assistente de IA.
 */
export function BuscaRapida() {
  const [aberta, setAberta] = useState(false);
  const [texto, setTexto] = useState("");
  const [resultado, setResultado] = useState<ResultadoBusca>({ clientes: [], oportunidades: [] });
  const [, iniciar] = useTransition();
  const router = useRouter();

  // Atalho de teclado e evento de abrir.
  useEffect(() => {
    function aoTeclar(e: KeyboardEvent) {
      // e.key pode vir vazio: o preenchimento automático do navegador dispara "teclas" sem tecla.
      if (e.key?.toLowerCase() === "k" && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        setAberta((v) => !v);
      }
    }
    const abrir = () => setAberta(true);
    window.addEventListener("keydown", aoTeclar);
    window.addEventListener(EVENTO_ABRIR_BUSCA, abrir);
    return () => {
      window.removeEventListener("keydown", aoTeclar);
      window.removeEventListener(EVENTO_ABRIR_BUSCA, abrir);
    };
  }, []);

  // Busca no servidor com "debounce": espera 200ms depois da última tecla.
  useEffect(() => {
    if (texto.trim().length < 2) return;
    const timer = setTimeout(() => {
      iniciar(async () => setResultado(await buscarAction(texto)));
    }, 200);
    return () => clearTimeout(timer);
  }, [texto]);

  function ir(href: string) {
    setAberta(false);
    setTexto("");
    router.push(href);
  }

  const termo = texto.trim();
  const temBusca = termo.length >= 2;
  const paginas = PAGINAS.filter((p) => p.rotulo.toLowerCase().includes(termo.toLowerCase()));

  return (
    <CommandDialog
      open={aberta}
      onOpenChange={setAberta}
      title="Busca rápida"
      description="Busque clientes, negócios e páginas, ou pergunte ao assistente."
    >
      {/* shouldFilter=false: quem filtra é o servidor (clientes/negócios) e o código acima (páginas). */}
      <Command shouldFilter={false}>
        <CommandInput value={texto} onValueChange={setTexto} placeholder="Buscar cliente, negócio, página… ou pergunte à IA" />
        <CommandList>
          <CommandEmpty>Nada encontrado.</CommandEmpty>

          {temBusca && (
            <CommandGroup heading="Assistente IA">
              <CommandItem value={`ia:${termo}`} onSelect={() => ir(`/assistente?q=${encodeURIComponent(termo)}`)}>
                <SparklesIcon className="text-marca-suave" />
                <span className="truncate">
                  Perguntar: <span className="font-medium">“{termo}”</span>
                </span>
              </CommandItem>
            </CommandGroup>
          )}

          {temBusca && resultado.clientes.length > 0 && (
            <CommandGroup heading="Clientes">
              {resultado.clientes.map((c) => (
                <CommandItem key={c.id} value={`cliente:${c.id}`} onSelect={() => ir(`/clientes/${c.id}`)}>
                  <UserIcon />
                  <span className="truncate">{c.titulo}</span>
                  <span className="ml-auto truncate text-xs text-muted-foreground">{c.detalhe}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          )}

          {temBusca && resultado.oportunidades.length > 0 && (
            <CommandGroup heading="Negócios no funil">
              {resultado.oportunidades.map((o) => (
                <CommandItem key={o.id} value={`negocio:${o.id}`} onSelect={() => ir(`/clientes/${o.clienteId}`)}>
                  <HandshakeIcon />
                  <span className="truncate">{o.titulo}</span>
                  <span className="ml-auto truncate text-xs text-muted-foreground">{o.detalhe}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          )}

          {paginas.length > 0 && (
            <CommandGroup heading="Páginas">
              {paginas.map((p) => (
                <CommandItem key={p.href} value={`pagina:${p.href}`} onSelect={() => ir(p.href)}>
                  <p.icone />
                  {p.rotulo}
                </CommandItem>
              ))}
            </CommandGroup>
          )}
        </CommandList>
      </Command>
      <div className="flex items-center justify-end gap-3 border-t px-3 py-2 text-[11px] text-muted-foreground">
        <span>
          <CommandShortcut className="ml-0">↑↓</CommandShortcut> navegar
        </span>
        <span>
          <CommandShortcut className="ml-0">Enter</CommandShortcut> abrir
        </span>
        <span>
          <CommandShortcut className="ml-0">Esc</CommandShortcut> fechar
        </span>
      </div>
    </CommandDialog>
  );
}
