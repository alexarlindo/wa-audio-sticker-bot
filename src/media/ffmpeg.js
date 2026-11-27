import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFile)

const FFMPEG_TIMEOUT_MS = 90_000
const MAX_OUTPUT_BUFFER = 64 * 1024 * 1024

/** Executa o ffmpeg com saída silenciosa; lança erro se falhar ou demorar demasiado. */
export async function ffmpeg(args) {
  await execFileAsync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], {
    timeout: FFMPEG_TIMEOUT_MS,
    maxBuffer: MAX_OUTPUT_BUFFER,
  })
}

async function ffprobe(args) {
  const { stdout } = await execFileAsync('ffprobe', ['-v', 'error', ...args])
  return stdout.trim()
}

/** Duração do ficheiro em segundos (0 se não for possível determinar). */
export async function probeDuration(file) {
  const output = await ffprobe(['-show_entries', 'format=duration', '-of', 'csv=p=0', file])
  return Number.parseFloat(output) || 0
}

/** Indica se o ficheiro tem pelo menos uma faixa de áudio. */
export async function hasAudioStream(file) {
  const output = await ffprobe(['-select_streams', 'a', '-show_entries', 'stream=index', '-of', 'csv=p=0', file])
  return output.length > 0
}
