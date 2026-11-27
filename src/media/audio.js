import { readFile } from 'node:fs/promises'
import { UserFacingError } from '../utils/errors.js'
import { ffmpeg } from './ffmpeg.js'

/** O WhatsApp não reproduz o som de stickers com áudio acima de ~1 MB. */
const MAX_AUDIO_BYTES = 1_000_000

/** Fundido curto nas pontas para evitar estalidos no corte. */
const FADE_SECONDS = 0.008

const BITRATES = ['32k', '24k', '16k']

/**
 * Converte qualquer áudio ou vídeo em Ogg/Opus mono a 48 kHz,
 * o formato usado pelo WhatsApp no som dos stickers.
 */
export async function encodeOpus(inputFile, outputFile, seconds) {
  const fadeOutStart = Math.max(0, seconds - FADE_SECONDS)
  const filters = `afade=t=in:d=${FADE_SECONDS},afade=t=out:st=${fadeOutStart}:d=${FADE_SECONDS}`

  for (const bitrate of BITRATES) {
    await ffmpeg([
      '-t', String(seconds), '-i', inputFile,
      '-vn', '-ac', '1', '-ar', '48000', '-af', filters,
      '-c:a', 'libopus', '-b:a', bitrate, '-f', 'ogg',
      outputFile,
    ])
    const audio = await readFile(outputFile)
    if (audio.length <= MAX_AUDIO_BYTES) return audio
  }

  throw new UserFacingError('o áudio ficou grande demais. Tenta um trecho mais curto.')
}
