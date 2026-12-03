import { config } from '../config.js'
import { UserFacingError } from '../utils/errors.js'
import { log } from '../utils/logger.js'
import { createSerialQueue } from '../utils/serial-queue.js'
import { replyJidFor, textOf, unwrap } from '../whatsapp/messages.js'
import { audioCommand } from './audio.js'

/** Comandos disponíveis. Para criar um novo, basta acrescentá-lo aqui. */
const COMMANDS = [audioCommand]

const enqueue = createSerialQueue()

const MAX_AGE_MS = 30 * 60 * 1000

function findCommand(text) {
  const word = text.split(/\s+/, 1)[0].toLowerCase()
  return COMMANDS.find((command) => command.name === word)
}

function shouldIgnore(message) {
  if (!message.message) return true
  if (message.key.remoteJid === 'status@broadcast') return true
  if (config.onlyMe && !message.key.fromMe) return true
  // Pedidos antigos que chegam da fila acumulada enquanto o bot esteve desligado não recebem resposta.
  const sentAt = Number(message.messageTimestamp || 0) * 1000
  if (sentAt && Date.now() - sentAt > MAX_AGE_MS) return true
  return false
}

/** Recebe cada mensagem nova e, se for um comando, executa-o na fila. */
export function handleMessage(sock, message) {
  if (shouldIgnore(message)) return

  const content = unwrap(message.message)
  const command = findCommand(textOf(content))
  if (!command) return

  const replyJid = replyJidFor(sock, message)
  const reply = (text) => sock.sendMessage(replyJid, { text }, { quoted: message })

  log.info(`Comando ${command.name} recebido em ${replyJid}`)

  enqueue(async () => {
    try {
      await command.run({ sock, message, content, replyJid, reply })
    } catch (error) {
      if (error instanceof UserFacingError) {
        await reply(`Não deu para criar o sticker: ${error.message}`).catch(() => {})
        return
      }
      log.error(`Falha no comando ${command.name}:`, error)
      await reply('Não deu para criar o sticker por um erro interno. Tenta de novo daqui a pouco.').catch(() => {})
    }
  })
}
