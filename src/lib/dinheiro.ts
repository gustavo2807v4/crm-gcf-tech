/**
 * Dinheiro circula pelo sistema em CENTAVOS (número inteiro).
 * Só vira "R$ 1.500,00" na hora de mostrar na tela.
 */

const formatador = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

export function formatarMoeda(centavos: number): string {
  return formatador.format(centavos / 100);
}

/** Versão compacta para eixos de gráfico: "R$ 1,2 mil". */
export function formatarMoedaCompacta(centavos: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(centavos / 100);
}

/**
 * Converte o que o usuário digitou em centavos.
 * Aceita "1.500,00", "1500,5", "1500", "R$ 250". Retorna null se inválido.
 */
export function paraCentavos(texto: string): number | null {
  let limpo = texto.replace(/R\$|\s/g, "");
  if (limpo === "") return null;
  // Formato brasileiro: ponto separa milhar, vírgula separa decimal.
  if (limpo.includes(",")) limpo = limpo.replace(/\./g, "").replace(",", ".");
  const valor = Number(limpo);
  if (!Number.isFinite(valor)) return null;
  return Math.round(valor * 100);
}

/** Centavos -> texto para preencher um input ("1500,00"). */
export function centavosParaInput(centavos: number): string {
  return (centavos / 100).toFixed(2).replace(".", ",");
}
