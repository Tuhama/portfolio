import type { ModelMessage } from "ai";
import { locales, type Locale } from "@/i18n/locales";
import { CHAT_LIMITS } from "@/lib/chat/limits";

type ChatRequest = {
  locale: Locale;
  messages: ModelMessage[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isLocale(value: unknown): value is Locale {
  return locales.some((locale) => locale === value);
}

/** Joins the text parts of a UI message and ignores every other part type. */
function messageText(parts: unknown): string | null {
  if (!Array.isArray(parts)) return null;

  return parts
    .filter(isRecord)
    .filter((part) => part.type === "text" && typeof part.text === "string")
    .map((part) => part.text)
    .join("")
    .trim();
}

/**
 * Checks the body `useChat` sends and rebuilds the messages from plain text.
 * Nothing else from the browser reaches the model: no system messages, files
 * or tool calls. Returns null when the request is not acceptable.
 */
export function parseChatRequest(body: unknown): ChatRequest | null {
  if (!isRecord(body) || !isLocale(body.locale) || !Array.isArray(body.messages)) {
    return null;
  }

  const messages: ModelMessage[] = [];
  let turns = 0;
  let replyLength = 0;

  for (const message of body.messages) {
    if (!isRecord(message)) return null;

    const content = messageText(message.parts);
    if (content === null) return null;

    if (message.role === "user") {
      turns += 1;
      replyLength = 0;
      if (!content || content.length > CHAT_LIMITS.maxMessageLength) return null;
      if (turns > CHAT_LIMITS.maxTurns) return null;
      messages.push({ role: "user", content });
    } else if (message.role === "assistant") {
      // The provider joins consecutive replies into one, so they share the limit.
      replyLength += content.length;
      if (replyLength > CHAT_LIMITS.maxReplyLength) return null;
      // A reply that failed before its first word is empty, and the API rejects empty text.
      if (content) messages.push({ role: "assistant", content });
    } else {
      return null;
    }
  }

  if (messages[0]?.role !== "user" || messages.at(-1)?.role !== "user") return null;

  return { locale: body.locale, messages };
}
