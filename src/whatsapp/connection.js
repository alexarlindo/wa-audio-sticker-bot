import makeWASocket, { DisconnectReason, fetchLatestBaileysVersion, useMultiFileAuthState } from 'baileys'
import QRCode from 'qrcode'
import qrTerminal from 'qrcode-terminal'
import { config } from '../config.js'
import { baileysLogger, log } from '../utils/logger.js'
import { getRememberedMessage } from './message-cache.js'

const RECONNECT_DELAY_MS = 3000

async function showQrCode(qr) {
  await QRCode.toFile(config.qrFile, qr, { width: 420, margin: 2 })
  qrTerminal.generate(qr, { small: true })
  log.info(`QR code guardado em ${config.qrFile}. No telemóvel: WhatsApp > Dispositivos conectados > Conectar dispositivo.`)
}

/**
 * Liga ao WhatsApp e volta a ligar automaticamente quando a ligação cai.
 *
 * @param {object} handlers
 * @param {(sock: import('baileys').WASocket, message: import('baileys').WAMessage) => void} handlers.onMessage
 */
export async function connect({ onMessage }) {
  const { state, saveCreds } = await useMultiFileAuthState(config.authDir)
  const { version } = await fetchLatestBaileysVersion()

  const sock = makeWASocket({
    version,
    auth: state,
    logger: baileysLogger,
    browser: ['Ubuntu', 'Chrome', '1.0'],
    getMessage: async (key) => getRememberedMessage(key.id),
  })

  sock.ev.on('creds.update', saveCreds)

  sock.ev.on('connection.update', async ({ connection, lastDisconnect, qr }) => {
    if (qr) await showQrCode(qr)

    if (connection === 'open') {
      const audience = config.onlyMe ? 'apenas o dono do número' : 'qualquer pessoa'
      log.info(`Ligado como ${sock.user?.id}. Comando ${config.command} disponível para ${audience}.`)
    }

    if (connection === 'close') {
      const statusCode = lastDisconnect?.error?.output?.statusCode
      if (statusCode === DisconnectReason.loggedOut) {
        log.error(`Sessão terminada no telemóvel. Apaga a pasta ${config.authDir}/ e inicia de novo para ler outro QR code.`)
        process.exit(1)
      }
      log.warn(`Ligação fechada (código ${statusCode}). A voltar a ligar...`)
      setTimeout(() => connect({ onMessage }), RECONNECT_DELAY_MS)
    }
  })

  sock.ev.on('messages.upsert', ({ messages }) => {
    for (const message of messages) onMessage(sock, message)
  })

  return sock
}
