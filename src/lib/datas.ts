/**
 * Datas de calendário (sem hora) são guardadas como meia-noite UTC.
 * Por isso tudo aqui trabalha em UTC: assim "2026-10-05" nunca vira
 * "04/10" por causa do fuso de Brasília (UTC-3).
 *
 * Funções puras (sem banco), usadas tanto no servidor quanto no navegador.
 */

export const FUSO_EMPRESA = "America/Sao_Paulo";

/** "2026-10-29" -> Date (meia-noite UTC). */
export function paraData(iso: string): Date {
  return new Date(`${iso}T00:00:00.000Z`);
}

/** Date -> "2026-10-29". */
export function paraISO(data: Date): string {
  return data.toISOString().slice(0, 10);
}

/** Hoje no fuso da empresa, como data de calendário (meia-noite UTC). */
export function hoje(agora: Date = new Date()): Date {
  const iso = new Intl.DateTimeFormat("en-CA", {
    timeZone: FUSO_EMPRESA,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(agora);
  return paraData(iso);
}

export function somarDias(data: Date, dias: number): Date {
  const nova = new Date(data);
  nova.setUTCDate(nova.getUTCDate() + dias);
  return nova;
}

export function somarMeses(data: Date, meses: number): Date {
  return new Date(
    Date.UTC(data.getUTCFullYear(), data.getUTCMonth() + meses, data.getUTCDate()),
  );
}

export function diferencaEmDias(de: Date, ate: Date): number {
  return Math.round((ate.getTime() - de.getTime()) / 86_400_000);
}

/** Primeiro dia do mês da data informada. */
export function inicioDoMes(data: Date): Date {
  return new Date(Date.UTC(data.getUTCFullYear(), data.getUTCMonth(), 1));
}

/** Último dia do mês da data informada. */
export function fimDoMes(data: Date): Date {
  return new Date(Date.UTC(data.getUTCFullYear(), data.getUTCMonth() + 1, 0));
}

/**
 * Data de vencimento num mês específico. Dia 31 em fevereiro vira dia 28/29.
 */
export function vencimentoNoMes(diaVencimento: number, mes: Date): Date {
  const ultimoDia = fimDoMes(mes).getUTCDate();
  return new Date(
    Date.UTC(mes.getUTCFullYear(), mes.getUTCMonth(), Math.min(diaVencimento, ultimoDia)),
  );
}

/** Próxima data de vencimento a partir de `referencia` (inclusive). */
export function proximoVencimento(diaVencimento: number, referencia: Date): Date {
  const desteMes = vencimentoNoMes(diaVencimento, referencia);
  if (desteMes >= referencia) return desteMes;
  return vencimentoNoMes(diaVencimento, somarMeses(inicioDoMes(referencia), 1));
}

export function formatarData(data: Date | null | undefined): string {
  if (!data) return "—";
  return new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC" }).format(data);
}

/** "out/26" — usado nos eixos do gráfico. */
export function formatarMesCurto(data: Date): string {
  const mes = new Intl.DateTimeFormat("pt-BR", { month: "short", timeZone: "UTC" })
    .format(data)
    .replace(".", "");
  return `${mes}/${String(data.getUTCFullYear()).slice(2)}`;
}
