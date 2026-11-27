import { generateMessageIDV2, prepareWAMessageMedia } from 'baileys'
import { baileysLogger } from '../utils/logger.js'
import { rememberMessage } from './message-cache.js'

const OPUS_MIMETYPE = 'audio/ogg; codecs=opus'

/**
 * Envia um sticker com som.
 *
 * O sticker e o áudio são carregados como dois ficheiros separados e depois
 * ligados numa única mensagem:
 *
 *   audioStickerMessage { message { stickerMessage { ..., audioMessage { ... } } } }
 *
 * @param {import('baileys').WASocket} sock
 * @param {string} jid
 * @param {import('../media/sound-sticker.js').SoundSticker} sticker
 * @returns {Promise<string>} id da mensagem enviada
 */
export async function sendSoundSticker(sock, jid, sticker) {
  const uploadOptions = { upload: sock.waUploadToServer, logger: baileysLogger }

  const { audioMessage } = await prepareWAMessageMedia(
    { audio: sticker.audio, mimetype: OPUS_MIMETYPE, seconds: sticker.seconds },
    uploadOptions,
  )
  const { stickerMessage } = await prepareWAMessageMedia({ sticker: sticker.webp }, uploadOptions)

  const message = {
    audioStickerMessage: {
      message: {
        stickerMessage: {
          ...stickerMessage,
          mimetype: 'image/webp',
          width: sticker.size,
          height: sticker.size,
          isAnimated: true,
          audioMessage: {
            ...audioMessage,
            mimetype: OPUS_MIMETYPE,
            seconds: sticker.seconds,
            waveform: undefined,
          },
        },
      },
    },
  }

  const messageId = generateMessageIDV2(sock.user?.id)
  rememberMessage(messageId, message)
  await sock.relayMessage(jid, message, { messageId })
  return messageId
}
