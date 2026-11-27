import { config } from '../config.js'
import { createSoundSticker } from '../media/sound-sticker.js'
import { UserFacingError } from '../utils/errors.js'
import { log } from '../utils/logger.js'
import { downloadMedia, quotedOf } from '../whatsapp/messages.js'
import { sendSoundSticker } from '../whatsapp/send-sound-sticker.js'

const USAGE =
  `Para criar um sticker com som:\n` +
  `- manda um vídeo com som e a legenda ${config.command}\n` +
  `- ou manda uma imagem/vídeo com a legenda ${config.command} respondendo a um áudio\n` +
  `- ou responde a um vídeo com o texto ${config.command}`

/**
 * Decide de onde vem a animação e de onde vem o som:
 *  1. a média da própria mensagem (vídeo ou imagem com legenda);
 *  2. senão, a média da mensagem citada;
 *  3. o som vem de um áudio citado, ou do próprio vídeo.
 */
async function resolveSources(sock, message, content) {
  const quoted = quotedOf(content, message.key.remoteJid)

  let visual = null
  let visualIsStill = false

  if (content.videoMessage) {
    visual = await downloadMedia(sock, message.key, content)
  } else if (content.imageMessage) {
    visual = await downloadMedia(sock, message.key, content)
    visualIsStill = true
  } else if (quoted?.message.videoMessage) {
    visual = await downloadMedia(sock, quoted.key, quoted.message)
  } else if (quoted?.message.imageMessage) {
    visual = await downloadMedia(sock, quoted.key, quoted.message)
    visualIsStill = true
  }

  let audio = null
  if (quoted?.message.audioMessage) {
    audio = await downloadMedia(sock, quoted.key, quoted.message)
  } else if (visual && !visualIsStill) {
    audio = visual
  }

  return { visual, visualIsStill, audio }
}

/** Comando !audio: transforma um vídeo (ou imagem + áudio) num sticker com som. */
export const audioCommand = {
  name: config.command,

  async run({ sock, message, content, replyJid, reply }) {
    const { visual, visualIsStill, audio } = await resolveSources(sock, message, content)
    if (!visual) return reply(USAGE)
    if (!audio) throw new UserFacingError('falta o som. Responde a um áudio ou usa um vídeo com som.')

    const startedAt = Date.now()
    const sticker = await createSoundSticker({
      visual,
      visualIsStill,
      audio,
      maxSeconds: config.maxSeconds,
      metadata: config.sticker,
    })
    const elapsed = ((Date.now() - startedAt) / 1000).toFixed(1)

    const id = await sendSoundSticker(sock, replyJid, sticker)
    log.info(
      `Sticker enviado para ${replyJid} (id ${id}, ${sticker.seconds}s, ` +
      `sticker ${Math.round(sticker.webp.length / 1024)} KB, som ${Math.round(sticker.audio.length / 1024)} KB, ` +
      `conversão ${elapsed}s)`,
    )
  },
}
