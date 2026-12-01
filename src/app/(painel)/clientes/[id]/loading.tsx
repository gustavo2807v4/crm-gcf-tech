import { CarregandoTabela } from "@/components/carregando";

// A ficha precisa do próprio loading.tsx: o de /clientes não cobre a busca
// dos dados de um cliente específico (rota dinâmica, com [id] na URL).
export default function Carregando() {
  return <CarregandoTabela linhas={4} />;
}
