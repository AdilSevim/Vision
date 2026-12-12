import {
  base64Length,
  HttpError,
  isObject,
  jsonHandler,
  validateBase64,
} from "../_shared/http.ts";
import { requestOpenAI } from "../_shared/openai.ts";

const MAX_AUDIO_BYTES = 10 * 1024 * 1024;
const audioExtensions = new Map([
  ["audio/m4a", "m4a"],
  ["audio/mp4", "mp4"],
  ["audio/mpeg", "mp3"],
  ["audio/webm", "webm"],
  ["audio/wav", "wav"],
  ["audio/x-m4a", "m4a"],
]);
const transcriptionError = "Ses yazıya dönüştürülemedi.";

Deno.serve(jsonHandler(base64Length(MAX_AUDIO_BYTES) + 16 * 1024, async ({ audioBase64, mimeType }) => {
  if (typeof mimeType !== "string") throw new HttpError(400, "Ses biçimini belirtin.");
  const extension = audioExtensions.get(mimeType);
  if (!extension) throw new HttpError(400, "M4A, MP4, MP3, WebM veya WAV biçiminde bir ses gönderin.");

  const base64 = validateBase64(
    audioBase64, MAX_AUDIO_BYTES,
    "Geçerli bir ses kaydı gönderin.", "Ses kaydı en fazla 10 MB olabilir.",
  );
  const decoded = atob(base64);
  const bytes = new Uint8Array(decoded.length);
  for (let i = 0; i < decoded.length; i++) bytes[i] = decoded.charCodeAt(i);

  const form = new FormData();
  form.append("file", new Blob([bytes], { type: mimeType }), `ses.${extension}`);
  form.append("model", Deno.env.get("STT_MODEL")?.trim() || "whisper-1");
  form.append("language", "tr");
  form.append("response_format", "json");

  const result = await requestOpenAI("audio/transcriptions", form, transcriptionError);
  if (!isObject(result) || typeof result.text !== "string") {
    throw new HttpError(502, transcriptionError);
  }
  const text = result.text.trim();
  if (!text) throw new HttpError(422, "Ses anlaşılamadı.");
  return { text };
}));
