import pino from 'pino'
import { config } from '../config.js'

/** Logger estruturado usado internamente pelo Baileys. */
export const baileysLogger = pino({ level: config.logLevel })

const timestamp = () => new Date().toISOString().slice(11, 19)

/** Logger simples e legível para as mensagens do próprio bot. */
export const log = {
  info: (...args) => console.log(timestamp(), 'INFO ', ...args),
  warn: (...args) => console.warn(timestamp(), 'WARN ', ...args),
  error: (...args) => console.error(timestamp(), 'ERROR', ...args),
}
