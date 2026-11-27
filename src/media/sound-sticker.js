import { createHash, randomUUID } from 'node:crypto'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { UserFacingError } from '../utils/errors.js'
import { withTempDir } from '../utils/temp-dir.js'
import { encodeAnimatedWebp } from './animation.js'
import { encodeOpus } from './audio.js'
import { hasAudioStream, probeDuration } from './ffmpeg.js'
import { buildStickerExif, setWebpExif } from './webp-exif.js'

const MIN_SECONDS = 0.2

/**
 * @typedef {object} SoundSticker
 * @property {Buffer} webp     sticker animado, com o sound-sha256 no EXIF
 * @property {Buffer} audio    áudio Ogg/Opus
 * @property {number} seconds  duração inteira, usada no campo `seconds` da mensagem
 * @property {number} size     largura e altura do sticker em píxeis
 */

/**
 * Gera os dois ficheiros de um sticker com som.
 *
 * @param {object} input
 * @param {Buffer} input.visual        vídeo, GIF ou imagem usado na animação
 * @param {boolean} input.visualIsStill  true se `visual` for uma imagem fixa
 * @param {Buffer} input.audio         ficheiro de onde sai o som (pode ser o próprio vídeo)
 * @param {number} input.maxSeconds
 * @param {{ pack: string, publisher: string }} input.metadata
 * @returns {Promise<SoundSticker>}
 */
export function createSoundSticker({ visual, visualIsStill, audio, maxSeconds, metadata }) {
  return withTempDir('sound-sticker', async (dir) => {
    const visualFile = join(dir, 'visual')
    const audioFile = join(dir, 'audio')
    await writeFile(visualFile, visual)
    await writeFile(audioFile, audio)

    if (!(await hasAudioStream(audioFile))) {
      throw new UserFacingError('esse ficheiro não tem som. Manda um vídeo com som, ou responde a um áudio.')
    }

    const duration = (await probeDuration(audioFile)) || maxSeconds
    const seconds = Math.min(maxSeconds, Math.max(MIN_SECONDS, duration))

    const opus = await encodeOpus(audioFile, join(dir, 'sound.ogg'), seconds)
    const { webp, size } = await encodeAnimatedWebp(visualFile, join(dir, 'sticker.webp'), {
      seconds,
      isStill: visualIsStill,
    })

    const exif = buildStickerExif({
      'sticker-pack-id': randomUUID(),
      'sticker-pack-name': metadata.pack,
      'sticker-pack-publisher': metadata.publisher,
      'sound-sha256': createHash('sha256').update(opus).digest('base64'),
    })

    return {
      webp: setWebpExif(webp, exif),
      audio: opus,
      seconds: Math.ceil(seconds),
      size,
    }
  })
}
