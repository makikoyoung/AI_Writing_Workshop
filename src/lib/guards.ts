import { BANNED_WRITER_PHRASES, GUARDRAIL_RESPONSE, WRITE_FOR_ME_PATTERNS } from "./prompts";

export function isWriteForMeRequest(text: string) {
  return WRITE_FOR_ME_PATTERNS.some((pattern) => pattern.test(text));
}

export function containsBlockedWriterLanguage(text: string) {
  return BANNED_WRITER_PHRASES.some((phrase) => text.includes(phrase));
}

export function normalizeAssistantReply(text: string) {
  const normalized = text.replace(/\r\n/g, "\n").trim();
  return normalized || GUARDRAIL_RESPONSE;
}

export function safeJsonParse<T>(text: string): T | null {
  const cleaned = text.replace(/```json|```/gi, "").trim();

  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (!match) {
      return null;
    }

    try {
      return JSON.parse(match[0]) as T;
    } catch {
      return null;
    }
  }
}
