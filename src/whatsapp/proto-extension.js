/**
 * Acrescenta ao protobuf do Baileys os dois campos usados pelos stickers com som:
 *
 *   Message.audioStickerMessage (134): FutureProofMessage
 *   StickerMessage.audioMessage  (26): AudioMessage
 *
 * O Baileys ainda não os conhece, por isso a codificação original é envolvida
 * e os campos extra são escritos no fim (a ordem dos campos não importa em protobuf).
 * Este módulo tem de ser importado antes de qualquer envio.
 */
import { proto } from 'baileys'

const WIRE_TYPE_LENGTH_DELIMITED = 2
const fieldTag = (fieldNumber) => ((fieldNumber << 3) | WIRE_TYPE_LENGTH_DELIMITED) >>> 0

const AUDIO_STICKER_MESSAGE_FIELD = 134
const STICKER_AUDIO_MESSAGE_FIELD = 26

function extendEncoder(Type, property, fieldNumber, InnerType) {
  const originalEncode = Type.encode

  Type.encode = function encode(message, writer) {
    writer = originalEncode.call(this, message, writer)
    if (message?.[property] != null) {
      InnerType.encode(message[property], writer.uint32(fieldTag(fieldNumber)).fork()).ldelim()
    }
    return writer
  }
}

extendEncoder(proto.Message, 'audioStickerMessage', AUDIO_STICKER_MESSAGE_FIELD, proto.Message.FutureProofMessage)
extendEncoder(proto.Message.StickerMessage, 'audioMessage', STICKER_AUDIO_MESSAGE_FIELD, proto.Message.AudioMessage)
