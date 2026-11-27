# Como funciona um sticker com som

Notas técnicas sobre o formato e sobre como este bot o produz. O WhatsApp pode mudar qualquer um destes detalhes sem aviso.

## Dois ficheiros, uma mensagem

| Parte | Formato | Limite | Tipo de upload |
|---|---|---|---|
| Sticker | WebP animado, quadrado, até 512 px | cerca de 1 MB (acima disso o servidor responde 413) | `sticker` |
| Som | Ogg/Opus, mono, 48 kHz | cerca de 1 MB | `audio` |

O WebP **não contém o áudio**. O EXIF do WebP leva apenas o `sound-sha256`, o SHA-256 em base64 do ficheiro de áudio sem cifrar. A ligação real entre os dois ficheiros está na mensagem.

## Estrutura da mensagem

```
Message {
  audioStickerMessage (134): FutureProofMessage {
    message (1): Message {
      stickerMessage (26): StickerMessage {
        url, directPath, mediaKey, fileSha256, fileEncSha256, fileLength,
        mimetype = "image/webp", width, height, isAnimated = true, ...
        audioMessage (26): AudioMessage {
          url, directPath, mediaKey, fileSha256, fileEncSha256, fileLength,
          seconds, mimetype = "audio/ogg; codecs=opus"
        }
      }
    }
  }
}
```

A mensagem é enviada como `<message type="media">` com `<enc mediatype="sticker">`.

## EXIF do sticker

Bloco TIFF big-endian com uma única tag `0x5741` (tipo UNDEFINED), cujo valor é um JSON:

```json
{
  "sticker-pack-id": "uuid",
  "sticker-pack-name": "Stickers com som",
  "sticker-pack-publisher": "wa-audio-sticker-bot",
  "sound-sha256": "base64 do SHA-256 do áudio"
}
```

O chunk `EXIF` é acrescentado ao ficheiro RIFF e a flag de EXIF é ligada no cabeçalho `VP8X`. Implementação em `src/media/webp-exif.js`.

## O que o projeto muda no Baileys

O Baileys 7.0.0-rc14 não tem os campos `audioStickerMessage` nem `StickerMessage.audioMessage`.

- `src/whatsapp/proto-extension.js` envolve as funções `encode` de `Message` e `StickerMessage` e escreve os campos 134 e 26 no fim. Em protobuf a ordem dos campos não importa, por isso o resultado é equivalente a ter os campos no `.proto`.
- `scripts/patch-baileys.js` (corre no `postinstall`) faz duas alterações de uma linha:
  - `normalizeMessageContent` passa a abrir `audioStickerMessage`, como já faz com `viewOnceMessage` e outros invólucros;
  - o `mediatype` do nó `<enc>` passa a ser calculado sobre a mensagem já aberta, o que dá `sticker`.

A versão do Baileys está fixa no `package.json` porque o patch procura trechos exatos do código.

## Conversão

1. **Som**: os primeiros `MAX_SECONDS` segundos passam a Opus mono 48 kHz a 32 kbps, com um fundido de 8 ms nas pontas para evitar estalidos. Se passar de 1 MB, tenta 24 e 16 kbps.
2. **Animação**: o vídeo é redimensionado para um quadrado, com as bordas transparentes. Começa em 512 px a 15 fps e vai baixando o tamanho, os fps e a qualidade até caber em 1 MB. Uma imagem fixa vira uma animação de 1 fps com a duração do som.
3. **EXIF**: é calculado o SHA-256 do áudio final e escrito no WebP.
4. **Envio**: os dois ficheiros são cifrados e carregados com `prepareWAMessageMedia`, e a mensagem é enviada com `relayMessage`.

## Compatibilidade

- A funcionalidade é ativada pela Meta conta a conta. Se a conta de quem recebe ainda não a tiver, o sticker pode aparecer sem som.
- Versões antigas do WhatsApp mostram "mensagem não compatível".
- O WhatsApp não exige que a animação e o som tenham a mesma duração; este bot usa a mesma duração para os dois.
