/**
 * Teste offline, sem ligar ao WhatsApp:
 *  - gera um vídeo de teste com som;
 *  - cria o sticker com som e confere o EXIF;
 *  - confere que a mensagem é codificada com os campos 134 e 26.
 *
 * Uso: npm run check
 */
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { proto } from 'baileys'
import '../src/whatsapp/proto-extension.js'
import { createSoundSticker } from '../src/media/sound-sticker.js'
import { withTempDir } from '../src/utils/temp-dir.js'

function step(name) {
  process.stdout.write(`- ${name}... `)
}

function makeTestVideo(file) {
  execFileSync('ffmpeg', [
    '-hide_banner', '-loglevel', 'error', '-y',
    '-f', 'lavfi', '-i', 'testsrc2=s=640x360:d=4',
    '-f', 'lavfi', '-i', 'sine=f=440:d=4',
    '-shortest', '-c:v', 'libx264', '-c:a', 'aac', file,
  ])
  return readFileSync(file)
}

await withTempDir('selftest', async (dir) => {
  step('a gerar vídeo de teste')
  const video = makeTestVideo(join(dir, 'test.mp4'))
  console.log('ok')

  step('a criar sticker com som')
  const sticker = await createSoundSticker({
    visual: video,
    visualIsStill: false,
    audio: video,
    maxSeconds: 10,
    metadata: { pack: 'teste', publisher: 'teste' },
  })
  assert.ok(sticker.webp.length < 1_000_000, 'sticker acima de 1 MB')
  assert.ok(sticker.webp.includes(Buffer.from('sound-sha256')), 'EXIF sem sound-sha256')
  console.log(`ok (${Math.round(sticker.webp.length / 1024)} KB, ${sticker.size}px, ${sticker.seconds}s)`)
})

step('a codificar a mensagem')
const encoded = Buffer.from(
  proto.Message.encode({
    audioStickerMessage: { message: { stickerMessage: { url: 'u', audioMessage: { url: 'a' } } } },
  }).finish(),
).toString('hex')
assert.ok(encoded.startsWith('b208'), 'campo 134 (audioStickerMessage) ausente')
assert.ok((encoded.match(/d201/g) ?? []).length >= 2, 'campo 26 (audioMessage) ausente')
console.log('ok')

console.log('\nTudo certo.')
