/**
 * Formato padrão que toda Server Action devolve para a tela.
 * O formulário usa `erros` para marcar campos e `mensagem` para o toast.
 * (Arquivo sem "server-only": é usado também nos Client Components.)
 */
export type EstadoAcao = {
  ok: boolean;
  mensagem?: string;
  erros?: Record<string, string>;
  /** Muda a cada envio, para a tela saber que chegou uma resposta nova. */
  enviadoEm?: number;
};

export const ESTADO_INICIAL: EstadoAcao = { ok: false };
