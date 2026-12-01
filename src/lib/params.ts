/**
 * Leitura segura de parâmetros de URL (?status=...). Qualquer coisa que o
 * usuário digite na barra de endereço chega aqui — então validamos.
 */
type Valor = string | string[] | undefined | null;

export function texto(valor: Valor): string | undefined {
  const v = Array.isArray(valor) ? valor[0] : valor;
  return v?.trim() || undefined;
}

/** Retorna o valor só se ele for um dos valores do enum. */
export function valorDoEnum<E extends Record<string, string>>(
  valor: Valor,
  enumeracao: E,
): E[keyof E] | undefined {
  const v = texto(valor);
  return v && Object.values(enumeracao).includes(v) ? (v as E[keyof E]) : undefined;
}
