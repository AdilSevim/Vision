import { HttpError, isObject } from "./http.ts";

export type ContentPart =
  | { type: "text"; text: string }
  | { type: "image_url"; image_url: { url: string; detail: "low" } };

const INVALID_MODEL_RESPONSE = "Yapay zekâ geçerli bir yanıt veremedi.";

export async function requestOpenAI(
  path: "chat/completions" | "audio/transcriptions",
  body: string | FormData,
  errorMessage: string,
): Promise<unknown> {
  const provider = Deno.env.get("AI_PROVIDER")?.trim().toLowerCase() || "openai";
  const key = Deno.env.get("OPENAI_API_KEY")?.trim();
  if (provider !== "openai" || !key) throw new HttpError(503, "Yapay zekâ servisi hazır değil.");

  const headers = new Headers({ Authorization: `Bearer ${key}` });
  if (typeof body === "string") headers.set("Content-Type", "application/json");

  try {
    const response = await fetch(`https://api.openai.com/v1/${path}`, {
      method: "POST",
      headers,
      body,
      redirect: "error",
      signal: AbortSignal.timeout(30_000),
    });
    if (response.ok) return await response.json();
  } catch {
    // Keep provider responses and credentials out of client-facing errors.
  }
  throw new HttpError(502, errorMessage);
}

export function modelResponseError(): HttpError {
  return new HttpError(502, INVALID_MODEL_RESPONSE);
}

export async function requestStructured(
  system: string,
  content: string | ContentPart[],
  name: string,
  schema: object,
): Promise<unknown> {
  const completion = await requestOpenAI("chat/completions", JSON.stringify({
    model: Deno.env.get("AI_MODEL")?.trim() || "gpt-5.4-mini",
    messages: [{ role: "system", content: system }, { role: "user", content }],
    response_format: { type: "json_schema", json_schema: { name, strict: true, schema } },
    reasoning_effort: "low",
    max_completion_tokens: 1200,
  }), INVALID_MODEL_RESPONSE);

  const choice: unknown = isObject(completion) && Array.isArray(completion.choices) ?
    completion.choices[0] : null;
  if (
    !isObject(choice) || choice.finish_reason !== "stop" ||
    !isObject(choice.message) || choice.message.refusal ||
    typeof choice.message.content !== "string"
  ) {
    throw modelResponseError();
  }
  try {
    return JSON.parse(choice.message.content);
  } catch {
    throw modelResponseError();
  }
}
