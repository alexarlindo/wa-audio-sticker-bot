/**
 * Configuração lida das variáveis de ambiente (ou do ficheiro .env).
 * Ver .env.example para a lista completa.
 */

function readBoolean(name, fallback) {
  const value = process.env[name]
  if (value === undefined || value === '') return fallback
  return ['1', 'true', 'yes', 'sim'].includes(value.toLowerCase())
}

function readNumber(name, fallback, { min, max }) {
  const raw = process.env[name]
  if (raw === undefined || raw === '') return fallback
  const value = Number(raw)
  if (!Number.isFinite(value) || value < min || value > max) {
    throw new Error(`${name} deve ser um número entre ${min} e ${max} (recebido: "${raw}")`)
  }
  return value
}

export const config = Object.freeze({
  command: (process.env.COMMAND || '!audio').toLowerCase(),
  onlyMe: readBoolean('ONLY_ME', false),
  maxSeconds: readNumber('MAX_SECONDS', 10, { min: 1, max: 30 }),
  authDir: process.env.AUTH_DIR || 'auth',
  qrFile: process.env.QR_FILE || 'qr.png',
  logLevel: process.env.LOG_LEVEL || 'warn',
  sticker: Object.freeze({
    pack: process.env.STICKER_PACK || 'Stickers com som',
    publisher: process.env.STICKER_PUBLISHER || 'wa-audio-sticker-bot',
  }),
})
