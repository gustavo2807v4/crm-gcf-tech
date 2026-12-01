import { BuscaRapida } from "@/components/layout/busca-rapida";
import { BarraMobile, Sidebar } from "@/components/layout/sidebar";
import { nomeDoUsuario } from "@/lib/auth/sessao";

/**
 * "(painel)" é um Route Group: os parênteses agrupam as rotas sob este
 * layout sem aparecer na URL (a home continua sendo "/").
 * Quem não está logado nem chega aqui: o src/proxy.ts manda para /login.
 */
export default function PainelLayout({ children }: LayoutProps<"/">) {
  const usuario = nomeDoUsuario();
  const demo = process.env.PAINEL_DEMO === "1";

  return (
    <div className="flex min-h-svh">
      {/* Ctrl+K em qualquer tela do painel */}
      <BuscaRapida />
      <Sidebar usuario={usuario} demo={demo} />
      <div className="flex min-w-0 flex-1 flex-col">
        <BarraMobile usuario={usuario} demo={demo} />
        <main className="mx-auto w-full max-w-[90rem] flex-1 px-4 py-6 md:px-8 md:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
