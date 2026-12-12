const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

export class HttpError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function hasFields(
  value: unknown,
  fields: readonly string[],
): value is Record<string, unknown> {
  return isObject(value) && Object.keys(value).length === fields.length &&
    fields.every((field) => Object.hasOwn(value, field));
}

export function isText(value: unknown, maxLength: number): value is string {
  return typeof value === "string" && value.trim().length > 0 &&
    value.trim().length <= maxLength;
}

export function isNullableText(value: unknown, maxLength: number): value is string | null {
  return value === null || isText(value, maxLength);
}

export function isNumberInRange(value: unknown, max: number): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= max;
}

export function base64Length(maxBytes: number): number {
  return Math.ceil(maxBytes / 3) * 4;
}

export function validateBase64(
  value: unknown,
  maxBytes: number,
  invalidMessage: string,
  sizeMessage: string,
): string {
  if (typeof value !== "string" || !value.length) throw new HttpError(400, invalidMessage);
  if (value.length > base64Length(maxBytes)) throw new HttpError(413, sizeMessage);

  const padding = value.endsWith("==") ? 2 : value.endsWith("=") ? 1 : 0;
  if (value.length % 4 !== 0 || /[^A-Za-z0-9+/]/.test(value.slice(0, value.length - padding))) {
    throw new HttpError(400, invalidMessage);
  }
  if (value.length / 4 * 3 - padding > maxBytes) throw new HttpError(413, sizeMessage);
  return value;
}

async function readJson(request: Request, maxBytes: number): Promise<Record<string, unknown>> {
  const reader = request.body?.getReader();
  if (!reader) throw new HttpError(400, "Geçerli bir JSON nesnesi gönderin.");

  const decoder = new TextDecoder("utf-8", { fatal: true });
  const chunks: string[] = [];
  let bytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxBytes) throw new HttpError(413, "İstek çok büyük.");
      chunks.push(decoder.decode(value, { stream: true }));
    }
    chunks.push(decoder.decode());
    const body: unknown = JSON.parse(chunks.join(""));
    if (isObject(body)) return body;
  } catch (error) {
    await reader.cancel().catch(() => undefined);
    if (error instanceof HttpError) throw error;
  } finally {
    reader.releaseLock();
  }
  throw new HttpError(400, "Geçerli bir JSON nesnesi gönderin.");
}

export function jsonHandler(
  maxBytes: number,
  handle: (body: Record<string, unknown>) => Promise<object>,
) {
  return async (request: Request): Promise<Response> => {
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders });
    try {
      // Supabase gateway verifies the JWT before invoking the handler.
      if (!/^Bearer \S+$/i.test(request.headers.get("Authorization") ?? "")) {
        throw new HttpError(401, "Oturum açmanız gerekiyor.");
      }
      if (request.method !== "POST") throw new HttpError(405, "POST isteği gönderin.");
      return Response.json(await handle(await readJson(request, maxBytes)), { headers: corsHeaders });
    } catch (error) {
      const failure = error instanceof HttpError ? error : new HttpError(500, "İşlem tamamlanamadı.");
      return Response.json({ error: failure.message }, { status: failure.status, headers: corsHeaders });
    }
  };
}
