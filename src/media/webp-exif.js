/**
 * Metadados EXIF de stickers do WhatsApp.
 *
 * O WhatsApp lê um bloco TIFF com uma única tag 0x5741 ("WA") cujo valor é um JSON
 * com o nome do pacote, o autor e, nos stickers com som, o `sound-sha256`.
 */

const WHATSAPP_EXIF_TAG = 0x5741
const TIFF_TYPE_UNDEFINED = 7
const TIFF_HEADER_SIZE = 26
const VP8X_FLAG_EXIF = 0x08

/** Monta o bloco EXIF (TIFF big-endian) com o JSON de metadados do sticker. */
export function buildStickerExif(metadata) {
  const json = Buffer.from(JSON.stringify(metadata), 'utf8')
  const header = Buffer.alloc(TIFF_HEADER_SIZE)

  header.write('MM', 0, 'ascii')                         // big-endian
  header.writeUInt16BE(0x002a, 2)                        // identificador TIFF
  header.writeUInt32BE(8, 4)                             // posição do IFD0
  header.writeUInt16BE(1, 8)                             // número de entradas
  header.writeUInt16BE(WHATSAPP_EXIF_TAG, 10)
  header.writeUInt16BE(TIFF_TYPE_UNDEFINED, 12)
  header.writeUInt32BE(json.length, 14)
  header.writeUInt32BE(TIFF_HEADER_SIZE, 18)             // posição dos dados
  header.writeUInt32BE(0, 22)                            // sem próximo IFD

  return Buffer.concat([header, json])
}

function readChunks(webp) {
  const chunks = []
  let offset = 12
  while (offset + 8 <= webp.length) {
    const id = webp.toString('ascii', offset, offset + 4)
    const length = webp.readUInt32LE(offset + 4)
    chunks.push({ id, data: webp.subarray(offset + 8, offset + 8 + length) })
    offset += 8 + length + (length % 2)
  }
  return chunks
}

function writeChunks(chunks) {
  const parts = []
  for (const { id, data } of chunks) {
    const header = Buffer.alloc(8)
    header.write(id, 0, 'ascii')
    header.writeUInt32LE(data.length, 4)
    parts.push(header, data)
    if (data.length % 2) parts.push(Buffer.alloc(1))
  }
  const body = Buffer.concat(parts)

  const riff = Buffer.alloc(12)
  riff.write('RIFF', 0, 'ascii')
  riff.writeUInt32LE(body.length + 4, 4)
  riff.write('WEBP', 8, 'ascii')

  return Buffer.concat([riff, body])
}

/** Devolve uma cópia do WebP (animado) com o chunk EXIF inserido ou substituído. */
export function setWebpExif(webp, exif) {
  const isWebp = webp.toString('ascii', 0, 4) === 'RIFF' && webp.toString('ascii', 8, 12) === 'WEBP'
  if (!isWebp) throw new Error('o ficheiro não é um WebP válido')

  const chunks = readChunks(webp).filter((chunk) => chunk.id !== 'EXIF')
  const vp8x = chunks.find((chunk) => chunk.id === 'VP8X')
  if (!vp8x) throw new Error('WebP sem cabeçalho VP8X (era esperado um WebP animado)')

  vp8x.data = Buffer.from(vp8x.data)
  vp8x.data[0] |= VP8X_FLAG_EXIF
  chunks.push({ id: 'EXIF', data: exif })

  return writeChunks(chunks)
}
