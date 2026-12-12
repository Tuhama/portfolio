import { anthropic, type AnthropicLanguageModelOptions } from "@ai-sdk/anthropic";
import {
  APICallError,
  createUIMessageStreamResponse,
  RetryError,
  streamText,
  type TextStreamPart,
  type ToolSet,
  toUIMessageStream,
} from "ai";
import type { ChatErrorCode } from "@/lib/chat/errors";
import { loadKnowledge } from "@/lib/chat/knowledge";
import { CHAT_LIMITS } from "@/lib/chat/limits";
import { buildSystemPrompt, localePrompt } from "@/lib/chat/prompt";
import { parseChatRequest } from "@/lib/chat/request";

export const maxDuration = 30;

class ChatError extends Error {
  constructor(readonly code: ChatErrorCode) {
    super(code);
  }
}

function errorResponse(status: number, error: ChatErrorCode): Response {
  return Response.json({ error }, { status });
}

function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin || !URL.canParse(origin)) return false;
  return new URL(origin).host === request.headers.get("host");
}

function rootCause(error: unknown): unknown {
  return RetryError.isInstance(error) ? error.lastError : error;
}

function toErrorCode(error: unknown): ChatErrorCode {
  const cause = rootCause(error);
  if (cause instanceof ChatError) return cause.code;
  if (APICallError.isInstance(cause) && cause.statusCode === 429) return "rate_limited";
  return "unavailable";
}

/** Leaves out the error's message and request body, which can contain the visitor's question. */
function logError(error: unknown): void {
  const cause = rootCause(error);
  console.error("[chat] request failed", {
    name: cause instanceof Error ? cause.name : typeof cause,
    status: APICallError.isInstance(cause) ? cause.statusCode : undefined,
  });
}

/**
 * A refusal, or a reply with no text, ends the stream normally. Turn both into
 * errors so the visitor doesn't see an empty or cut-off answer without a reason.
 */
function failWithoutAnswer() {
  let hasText = false;

  return new TransformStream<TextStreamPart<ToolSet>, TextStreamPart<ToolSet>>({
    transform(part, controller) {
      if (part.type === "text-delta" && part.text.trim()) hasText = true;

      if (part.type === "finish" && part.finishReason === "content-filter") {
        controller.enqueue({ type: "error", error: new ChatError("refused") });
      } else if (part.type === "finish" && part.finishReason !== "error" && !hasText) {
        controller.enqueue({ type: "error", error: new ChatError("unavailable") });
      } else {
        controller.enqueue(part);
      }
    },
  });
}

export async function POST(request: Request): Promise<Response> {
  if (process.env.CHAT_ENABLED !== "true") return errorResponse(404, "disabled");
  if (!isSameOrigin(request)) return errorResponse(403, "forbidden");

  const chat = parseChatRequest(await request.json().catch(() => null));
  if (!chat) return errorResponse(400, "invalid_request");

  const result = streamText({
    model: anthropic("claude-haiku-5-5"),
    instructions: [
      {
        role: "system",
        content: buildSystemPrompt(await loadKnowledge()),
        providerOptions: { anthropic: { cacheControl: { type: "ephemeral" } } },
      },
      { role: "system", content: localePrompt(chat.locale) },
    ],
    messages: chat.messages,
    maxOutputTokens: CHAT_LIMITS.maxOutputTokens,
    providerOptions: {
      anthropic: { effort: "low" } satisfies AnthropicLanguageModelOptions,
    },
    abortSignal: request.signal,
    onError: ({ error }) => logError(error),
    onEnd: ({ totalUsage }) => {
      console.info("[chat] usage", {
        input: totalUsage.inputTokens,
        cacheRead: totalUsage.inputTokenDetails.cacheReadTokens,
        cacheWrite: totalUsage.inputTokenDetails.cacheWriteTokens,
        output: totalUsage.outputTokens,
      });
    },
  });

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({
      stream: result.stream.pipeThrough(failWithoutAnswer()),
      sendReasoning: false,
      onError: toErrorCode,
    }),
  });
}
