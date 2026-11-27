import { downloadMediaMessage, jidNormalizedUser, normalizeMessageContent } from 'baileys'
import { baileysLogger } from '../utils/logger.js'

/** Conteúdo real da mensagem, sem os invólucros (temporária, ver uma vez, etc.). */
export const unwrap = normalizeMessageContent

/** Texto ou legenda de uma mensagem, sem espaços nas pontas. */
export function textOf(content) {
  return (
    content?.videoMessage?.caption ||
    content?.imageMessage?.caption ||
    content?.extendedTextMessage?.text ||
    content?.conversation ||
    ''
  ).trim()
}

/** Informação da mensagem citada (resposta), se existir. */
export function quotedOf(content, chatJid) {
  const contextInfo = (content?.videoMessage || content?.imageMessage || content?.extendedTextMessage)?.contextInfo
  const message = unwrap(contextInfo?.quotedMessage)
  if (!message) return null

  return {
    message,
    key: { remoteJid: chatJid, id: contextInfo.stanzaId, participant: contextInfo.participant, fromMe: false },
  }
}

/**
 * Conversa para onde a resposta deve ir.
 * A conversa "Mensagem para mim" chega identificada pelo LID da própria conta;
 * respondendo pelo número de telefone a mensagem chega a todos os dispositivos.
 */
export function replyJidFor(sock, message) {
  const chatJid = message.key.remoteJid
  const ownLid = sock.user?.lid ? jidNormalizedUser(sock.user.lid) : null
  return ownLid && chatJid === ownLid ? jidNormalizedUser(sock.user.id) : chatJid
}

/** Descarrega a média (vídeo, imagem, áudio) de uma mensagem. */
export function downloadMedia(sock, key, content) {
  return downloadMediaMessage({ key, message: content }, 'buffer', {}, {
    logger: baileysLogger,
    reuploadRequest: sock.updateMediaMessage,
  })
}
