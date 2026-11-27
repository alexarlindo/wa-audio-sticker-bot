/**
 * Erro cuja mensagem pode ser mostrada a quem usou o comando
 * (por exemplo: "esse vídeo não tem som").
 * Qualquer outro erro é tratado como falha interna e só aparece no log.
 */
export class UserFacingError extends Error {
  constructor(message) {
    super(message)
    this.name = 'UserFacingError'
  }
}
