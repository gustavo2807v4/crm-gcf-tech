"use server";

import { sessaoValida } from "@/lib/auth/sessao";
import { listarClientes, listarOportunidades } from "@/lib/data";
import { ROTULO_ETAPA, ROTULO_STATUS_CLIENTE } from "@/lib/rotulos";

export type ResultadoBusca = {
  clientes: { id: string; titulo: string; detalhe: string }[];
  oportunidades: { id: string; titulo: string; detalhe: string; clienteId: string }[];
};

/** Busca do Ctrl+K: clientes e negócios do funil que batem com o texto. */
export async function buscarAction(texto: string): Promise<ResultadoBusca> {
  const busca = texto.trim().slice(0, 100);
  if (busca.length < 2 || !(await sessaoValida())) return { clientes: [], oportunidades: [] };

  const [clientes, oportunidades] = await Promise.all([
    listarClientes({ busca }),
    listarOportunidades({ busca, apenasRecentes: true }),
  ]);
  return {
    clientes: clientes.slice(0, 6).map((c) => ({
      id: c.id,
      titulo: c.empresa ?? c.nome,
      detalhe: [c.empresa ? c.nome : null, ROTULO_STATUS_CLIENTE[c.status]].filter(Boolean).join(" · "),
    })),
    oportunidades: oportunidades.slice(0, 5).map((o) => ({
      id: o.id,
      titulo: o.titulo,
      detalhe: `${o.cliente.empresa ?? o.cliente.nome} · ${ROTULO_ETAPA[o.etapa]}`,
      clienteId: o.cliente.id,
    })),
  };
}
