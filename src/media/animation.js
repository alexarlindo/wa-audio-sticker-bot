import { readFile } from 'node:fs/promises'
import { UserFacingError } from '../utils/errors.js'
import { ffmpeg } from './ffmpeg.js'

/** O servidor do WhatsApp rejeita stickers acima de ~1 MB; a margem cobre o EXIF. */
const MAX_STICKER_BYTES = 1_000_000 - 4096

/** Tentativas da mais bonita para a mais leve, até o ficheiro caber no limite. */
const QUALITY_STEPS = [
  { size: 512, fps: 15, quality: 50 },
  { size: 512, fps: 12, quality: 40 },
  { size: 384, fps: 12, quality: 40 },
  { size: 320, fps: 10, quality: 30 },
  { size: 256, fps: 8, quality: 25 },
]

/** Redimensiona para um quadrado, mantendo a proporção e preenchendo as bordas com transparência. */
function squareFilter(size, fps) {
  return [
    `fps=${fps}`,
    `scale=${size}:${size}:force_original_aspect_ratio=decrease`,
    'format=rgba',
    `pad=${size}:${size}:(ow-iw)/2:(oh-ih)/2:color=0x00000000`,
  ].join(',')
}

/**
 * Converte um vídeo, GIF ou imagem num WebP animado quadrado.
 * Uma imagem fixa vira uma animação de 1 fps com a duração do áudio.
 *
 * @returns {Promise<{ webp: Buffer, size: number }>}
 */
export async function encodeAnimatedWebp(inputFile, outputFile, { seconds, isStill }) {
  const input = isStill
    ? ['-loop', '1', '-framerate', '1', '-t', String(seconds), '-i', inputFile]
    : ['-t', String(seconds), '-i', inputFile]

  for (const step of QUALITY_STEPS) {
    const fps = isStill ? 1 : step.fps
    await ffmpeg([
      ...input, '-an',
      '-vf', squareFilter(step.size, fps),
      '-c:v', 'libwebp_anim', '-lossless', '0', '-q:v', String(step.quality),
      '-compression_level', '3', '-loop', '0',
      outputFile,
    ])
    const webp = await readFile(outputFile)
    if (webp.length <= MAX_STICKER_BYTES) return { webp, size: step.size }
  }

  throw new UserFacingError('o vídeo é pesado demais para virar sticker. Tenta um trecho mais curto.')
}
