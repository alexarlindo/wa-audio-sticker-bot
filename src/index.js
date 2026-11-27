// A extensão do protobuf tem de ser carregada antes de qualquer envio.
import './whatsapp/proto-extension.js'

import { handleMessage } from './commands/router.js'
import { log } from './utils/logger.js'
import { connect } from './whatsapp/connection.js'

process.on('unhandledRejection', (error) => log.error('Erro não tratado:', error))

await connect({ onMessage: handleMessage })
