/**
 * Guarda as últimas mensagens enviadas para o Baileys as poder reenviar
 * quando um destinatário pede uma nova tentativa (retry).
 */
const MAX_ENTRIES = 500

const messages = new Map()

export function rememberMessage(id, message) {
  messages.set(id, message)
  if (messages.size > MAX_ENTRIES) {
    messages.delete(messages.keys().next().value)
  }
}

export function getRememberedMessage(id) {
  return messages.get(id)
}
