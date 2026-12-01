/**
 * Erros "esperados" da regra de negócio. A mensagem é segura para mostrar ao
 * usuário (ou devolver na API). Qualquer outro erro é bug e vira 500.
 */
export class ErroDeNegocio extends Error {
  constructor(
    message: string,
    // 429/502/503: problemas num serviço externo (ex.: a IA) — limite, erro ou não configurado.
    readonly status: 400 | 404 | 409 | 429 | 502 | 503 = 400,
  ) {
    super(message);
    this.name = "ErroDeNegocio";
  }
}

export class NaoEncontrado extends ErroDeNegocio {
  constructor(entidade: string) {
    super(`${entidade} não encontrado(a)`, 404);
    this.name = "NaoEncontrado";
  }
}
