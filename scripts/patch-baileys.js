/**
 * Ajustes mínimos ao Baileys para enviar stickers com som.
 * Corre automaticamente depois do `npm install` (script postinstall) e pode ser repetido sem efeitos.
 *
 * 1. normalizeMessageContent passa a abrir o invólucro `audioStickerMessage`.
 * 2. O nó <enc> passa a receber mediatype="sticker" quando a mensagem é um sticker com som.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'

const require = createRequire(import.meta.url)
const baileysRoot = dirname(require.resolve('baileys/package.json'))

const PATCHES = [
  {
    file: 'lib/Utils/messages.js',
    find: 'return (message?.ephemeralMessage ||',
    replace: 'return (message?.audioStickerMessage ||\n            message?.ephemeralMessage ||',
  },
  {
    file: 'lib/Socket/messages-send.js',
    find: 'const mediaType = getMediaType(message);',
    replace: 'const mediaType = getMediaType(normalizeMessageContent(message));',
  },
]

for (const { file, find, replace } of PATCHES) {
  const path = join(baileysRoot, file)
  const source = readFileSync(path, 'utf8')

  if (source.includes(replace)) {
    console.log(`[patch-baileys] ${file}: já aplicado`)
    continue
  }
  if (!source.includes(find)) {
    throw new Error(`[patch-baileys] ${file}: trecho não encontrado. A versão do Baileys mudou?`)
  }

  writeFileSync(path, source.replace(find, replace))
  console.log(`[patch-baileys] ${file}: aplicado`)
}
