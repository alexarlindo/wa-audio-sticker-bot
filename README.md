# wa-audio-sticker-bot

Bot de WhatsApp que transforma vídeos em **stickers com som**.

Qualquer pessoa manda um vídeo com a legenda `!audio`, e o bot responde na mesma conversa com um sticker animado que toca o som do vídeo. Funciona em conversas privadas, em grupos e na conversa "Mensagem para mim".

> **Aviso.** Projeto não oficial, sem qualquer relação com o WhatsApp ou a Meta. Usa a biblioteca não oficial [Baileys](https://github.com/WhiskeySockets/Baileys) e um tipo de mensagem que o WhatsApp ainda está a testar. Pode deixar de funcionar a qualquer momento, e o número usado pode ser **banido**. Recomenda-se um número secundário. Usa por tua conta e risco.

## Índice

- [Como funciona para quem usa](#como-funciona-para-quem-usa)
- [Requisitos](#requisitos)
- [Instalação](#instalação)
- [Ligar o bot ao WhatsApp](#ligar-o-bot-ao-whatsapp)
- [Configuração](#configuração)
- [Manter o bot ligado](#manter-o-bot-ligado)
- [Resolução de problemas](#resolução-de-problemas)
- [Estrutura do projeto](#estrutura-do-projeto)
- [Como funciona por dentro](#como-funciona-por-dentro)
- [Licença](#licença)

## Como funciona para quem usa

Há três formas de pedir um sticker:

| O que mandar | O que o bot faz |
|---|---|
| Um vídeo ou GIF **com som** e a legenda `!audio` | Usa a imagem e o som do vídeo |
| Uma imagem ou vídeo com a legenda `!audio`, **em resposta a uma mensagem de áudio** | Usa a imagem/vídeo e o som do áudio respondido |
| A mensagem de texto `!audio`, **em resposta a um vídeo** | Usa o vídeo respondido |

Passo a passo, no telemóvel:

1. Abre a conversa (privada ou grupo) onde o bot está.
2. Toca no clipe, escolhe um vídeo curto com som.
3. Na legenda, escreve `!audio` e envia.
4. Em alguns segundos o bot responde com o sticker. Toca nele para ouvir o som.

Para guardar o sticker, toca nele e escolhe **Adicionar aos favoritos**.

Regras:

- Só os primeiros 10 segundos são usados (configurável com `MAX_SECONDS`).
- Vídeos sem som recebem uma resposta a explicar o que falta.
- Quem recebe o sticker precisa de uma versão do WhatsApp que já reproduza stickers com som. Em versões antigas aparece "Recebeste uma mensagem que não é compatível com a tua versão do WhatsApp"; basta atualizar a aplicação.

## Requisitos

- **Node.js 22** ou mais recente
- **ffmpeg** com suporte a `libwebp` e `libopus` (as versões dos gestores de pacotes já incluem)
- Um número de WhatsApp para o bot (de preferência secundário)

Instalar o ffmpeg:

| Sistema | Comando |
|---|---|
| Ubuntu / Debian | `sudo apt install ffmpeg` |
| macOS | `brew install ffmpeg` |
| Windows | `winget install Gyan.FFmpeg` |

## Instalação

```bash
git clone https://github.com/alexarlindo/wa-audio-sticker-bot.git
cd wa-audio-sticker-bot
npm install
npm run check
```

O `npm install` instala as dependências e aplica um pequeno ajuste ao Baileys (ver [Como funciona por dentro](#como-funciona-por-dentro)).

O `npm run check` faz um teste completo sem ligar ao WhatsApp: gera um vídeo, cria o sticker e valida a mensagem. Se terminar com "Tudo certo.", está pronto.

## Ligar o bot ao WhatsApp

```bash
npm start
```

Na primeira vez aparece um QR code no terminal; a mesma imagem fica guardada em `qr.png`.

1. No telemóvel do número do bot, abre o WhatsApp.
2. Vai a **Definições > Dispositivos conectados > Conectar dispositivo**.
3. Lê o QR code.

O QR muda a cada 20 segundos. Se expirar, abre o `qr.png` de novo (é atualizado automaticamente).

Quando aparecer `Ligado como ...` no terminal, o bot está pronto. A sessão fica guardada na pasta `auth/`, por isso nas próximas vezes não é preciso ler o QR outra vez.

> A pasta `auth/` dá acesso total à conta do WhatsApp. Não a partilhes nem a publiques. Ela já está no `.gitignore`.

Para desligar o bot do número: no telemóvel, em **Dispositivos conectados**, termina a sessão do dispositivo, e apaga a pasta `auth/`.

## Configuração

Copia o ficheiro de exemplo e edita os valores:

```bash
cp .env.example .env
```

| Variável | Padrão | Descrição |
|---|---|---|
| `COMMAND` | `!audio` | Palavra que ativa o bot |
| `ONLY_ME` | `0` | `1` faz o bot responder apenas ao próprio número |
| `MAX_SECONDS` | `10` | Duração máxima do sticker (1 a 30 segundos) |
| `STICKER_PACK` | `Stickers com som` | Nome do pacote mostrado no sticker |
| `STICKER_PUBLISHER` | `wa-audio-sticker-bot` | Autor mostrado no sticker |
| `AUTH_DIR` | `auth` | Pasta da sessão do WhatsApp |
| `QR_FILE` | `qr.png` | Onde guardar a imagem do QR code |
| `LOG_LEVEL` | `warn` | Detalhe dos logs do Baileys (`info`, `debug`, ...) |

As variáveis também podem ser passadas diretamente:

```bash
ONLY_ME=1 MAX_SECONDS=5 npm start
```

## Manter o bot ligado

O bot só responde enquanto o processo estiver a correr. Para o deixar ligado num servidor, uma opção simples é o [pm2](https://pm2.keymetrics.io/):

```bash
npm install -g pm2
pm2 start npm --name wa-audio-sticker-bot -- start
pm2 save
pm2 logs wa-audio-sticker-bot
```

Na primeira vez, corre `npm start` normalmente para ler o QR code; depois disso o pm2 usa a sessão guardada.

## Resolução de problemas

| Problema | Causa provável | Solução |
|---|---|---|
| O bot não responde | O processo parou ou a sessão terminou | Vê o terminal. Se disser "Sessão terminada", apaga `auth/` e liga de novo |
| "Esse ficheiro não tem som" | O vídeo não tem faixa de áudio | Usa um vídeo com som, ou responde a um áudio |
| O sticker chega sem som | A conta ainda não tem a funcionalidade de stickers com som | Atualiza o WhatsApp; a Meta ativa a função gradualmente |
| "Mensagem não compatível" | WhatsApp desatualizado de quem recebe | Atualizar o WhatsApp na loja de aplicações |
| `trecho não encontrado` no `npm install` | A versão do Baileys mudou | Mantém a versão fixada no `package.json` |
| `ffmpeg: not found` | ffmpeg não instalado ou fora do PATH | Instala o ffmpeg (ver [Requisitos](#requisitos)) |

## Estrutura do projeto

```
src/
  index.js                    ponto de entrada
  config.js                   leitura das variáveis de ambiente
  commands/
    router.js                 deteta comandos, fila de execução e respostas de erro
    audio.js                  comando !audio
  media/
    sound-sticker.js          gera o par sticker + som
    animation.js              vídeo/GIF/imagem para WebP animado
    audio.js                  áudio para Ogg/Opus
    webp-exif.js              metadados EXIF do sticker
    ffmpeg.js                 chamadas ao ffmpeg e ffprobe
  whatsapp/
    connection.js             ligação, QR code e reconexão
    messages.js               leitura de mensagens e download de média
    send-sound-sticker.js     upload e envio do sticker com som
    proto-extension.js        campos de protobuf do sticker com som
    message-cache.js          mensagens recentes para reenvio
  utils/
    errors.js, logger.js, serial-queue.js, temp-dir.js
scripts/
  patch-baileys.js            ajuste aplicado no npm install
  selftest.js                 teste offline (npm run check)
docs/
  como-funciona.md            detalhes técnicos do formato
```

Para acrescentar um comando novo, cria um ficheiro em `src/commands/` com `name` e `run`, e regista-o na lista `COMMANDS` em `src/commands/router.js`.

## Como funciona por dentro

Um sticker com som não é um ficheiro único. São dois ficheiros ligados numa só mensagem:

1. um sticker WebP animado, que leva no EXIF o hash SHA-256 do áudio;
2. um áudio Ogg/Opus, carregado como uma nota de voz.

O Baileys ainda não conhece este tipo de mensagem, por isso o projeto acrescenta os campos em falta ao protobuf e faz dois ajustes pequenos à biblioteca. Os detalhes estão em [docs/como-funciona.md](docs/como-funciona.md).

O formato foi documentado pelo projeto [Shirtep/WA-audio-stickers](https://github.com/Shirtep/WA-audio-stickers), uma extensão para o WhatsApp Web. Este bot é uma implementação independente desse formato e não reutiliza código dele.

## Licença

[MIT](LICENSE)
