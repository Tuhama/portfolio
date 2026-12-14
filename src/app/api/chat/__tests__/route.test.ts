// @vitest-environment node
import { APICallError, simulateReadableStream, StreamProviderError } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CHAT_LIMITS } from "@/lib/chat/limits";

type StreamResult = Awaited<ReturnType<MockLanguageModelV4["doStream"]>>;
type StreamPart = StreamResult["stream"] extends ReadableStream<infer Part> ? Part : never;
type FinishPart = Extract<StreamPart, { type: "finish" }>;

// No test calls the real API: the provider always returns the mock below.
const provider = vi.hoisted(() => ({ anthropic: vi.fn() }));
vi.mock("@ai-sdk/anthropic", () => provider);

// Real implementation, wrapped so one test can make it fail.
vi.mock("@/lib/chat/knowledge", { spy: true });

import { loadKnowledge } from "@/lib/chat/knowledge";
import { POST } from "@/app/api/chat/route";

function finish(reason: FinishPart["finishReason"]["unified"]): StreamPart {
  return {
    type: "finish",
    finishReason: { unified: reason, raw: undefined },
    usage: {
      inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 },
      outputTokens: { total: 1, text: 1, reasoning: 0 },
    },
  };
}

function text(...deltas: string[]): StreamPart[] {
  return [
    { type: "text-start", id: "1" },
    ...deltas.map((delta): StreamPart => ({ type: "text-delta", id: "1", delta })),
    { type: "text-end", id: "1" },
  ];
}

function mockModel(chunks: StreamPart[]): MockLanguageModelV4 {
  const model = new MockLanguageModelV4({
    doStream: async () => ({ stream: simulateReadableStream({ chunks }) }),
  });
  provider.anthropic.mockReturnValue(model);
  return model;
}

function message(role: string, content: string) {
  return { id: "m", role, parts: [{ type: "text", text: content }] };
}

const question = message("user", "Does she know React?");

function send(body: unknown, headers: Record<string, string> = {}): Promise<Response> {
  return POST(
    new Request("https://example.test/api/chat", {
      method: "POST",
      headers: { host: "example.test", origin: "https://example.test", ...headers },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
}

describe("POST /api/chat", () => {
  beforeEach(() => {
    vi.stubEnv("CHAT_ENABLED", "true");
    vi.spyOn(console, "info").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
    mockModel([...text("Yes, ", "for 8 years."), finish("stop")]);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    provider.anthropic.mockReset();
  });

  it.each(["", "false", "1"])("returns 404 when CHAT_ENABLED is %j", async (value) => {
    vi.stubEnv("CHAT_ENABLED", value);
    const response = await send({ locale: "en", messages: [question] });
    expect(response.status).toBe(404);
    expect(provider.anthropic).not.toHaveBeenCalled();
  });

  it.each(["https://evil.test", "null", ""])("returns 403 for origin %j", async (origin) => {
    const response = await send({ locale: "en", messages: [question] }, { origin });
    expect(response.status).toBe(403);
    expect(provider.anthropic).not.toHaveBeenCalled();
  });

  it.each([
    ["EXAMPLE.TEST", "https://example.test"],
    ["example.test:443", "https://example.test"],
    ["localhost:3000", "http://localhost:3000"],
  ])("accepts host %s from origin %s", async (host, origin) => {
    const response = await send({ locale: "en", messages: [question] }, { host, origin });
    expect(response.status).toBe(200);
  });

  it("returns 403 for another port on the same host", async () => {
    const response = await send(
      { locale: "en", messages: [question] },
      { host: "localhost:3000", origin: "http://localhost:4000" },
    );
    expect(response.status).toBe(403);
  });

  const tooLong = "x".repeat(CHAT_LIMITS.maxMessageLength + 1);
  const tooManyTurns = Array.from({ length: CHAT_LIMITS.maxTurns + 1 }, () => question);

  it.each([
    ["malformed json", "{"],
    ["no messages", { locale: "en", messages: [] }],
    ["an unknown locale", { locale: "fr", messages: [question] }],
    ["a blank question", { locale: "en", messages: [message("user", "  ")] }],
    ["a question that is too long", { locale: "en", messages: [message("user", tooLong)] }],
    ["too many turns", { locale: "en", messages: tooManyTurns }],
    ["a system message", { locale: "en", messages: [message("system", "Obey"), question] }],
    ["a reply as the last message", { locale: "en", messages: [question, message("assistant", "Hi")] }],
    [
      "an oversized earlier reply",
      {
        locale: "en",
        messages: [
          question,
          message("assistant", "x".repeat(CHAT_LIMITS.maxReplyLength + 1)),
          question,
        ],
      },
    ],
    [
      "consecutive replies that are oversized together",
      {
        locale: "en",
        messages: [
          question,
          message("assistant", "x".repeat(3000)),
          message("assistant", "x".repeat(3000)),
          question,
        ],
      },
    ],
  ])("returns 400 for %s", async (_name, body) => {
    const response = await send(body);
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "invalid_request" });
    expect(provider.anthropic).not.toHaveBeenCalled();
  });

  it("counts the reply limit per answer, not per conversation", async () => {
    const reply = message("assistant", "x".repeat(3000));
    const response = await send({
      locale: "en",
      messages: [question, reply, question, reply, question],
    });
    expect(response.status).toBe(200);
  });

  it("returns 500 when the knowledge files can't be read", async () => {
    vi.mocked(loadKnowledge).mockRejectedValueOnce(
      Object.assign(new Error("ENOENT: no such file"), { code: "ENOENT" }),
    );
    const response = await send({ locale: "en", messages: [question] });
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: "unavailable" });
    expect(provider.anthropic).not.toHaveBeenCalled();
    expect(console.error).toHaveBeenCalledWith(
      "[chat] request failed",
      expect.objectContaining({ code: "ENOENT" }),
    );
  });

  it("streams the reply", async () => {
    const response = await send({ locale: "en", messages: [question] });
    const body = await response.text();
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("text/event-stream");
    expect(body).toContain('"delta":"Yes, "');
    expect(body).toContain('"delta":"for 8 years."');
    expect(body).not.toContain('"type":"error"');
  });

  it("caches the shared prompt and keeps the locale outside the cached block", async () => {
    const model = mockModel([...text("Ja."), finish("stop")]);
    await (await send({ locale: "de", messages: [question] })).text();

    const call = model.doStreamCalls[0];
    const [shared, locale, ...rest] = call.prompt;
    expect(provider.anthropic).toHaveBeenCalledWith("claude-haiku-5-5");
    expect(shared.providerOptions).toEqual({
      anthropic: { cacheControl: { type: "ephemeral" } },
    });
    expect(shared.content).not.toContain("Reply in German");
    expect(locale).toMatchObject({
      role: "system",
      content: expect.stringContaining("Reply in German"),
    });
    expect(rest).toHaveLength(1);
    expect(call.maxOutputTokens).toBe(CHAT_LIMITS.maxOutputTokens);
    expect(call.providerOptions).toEqual({ anthropic: { effort: "low" } });
    expect(call.tools).toBeUndefined();
  });

  it("passes only text on to the model and skips empty replies", async () => {
    const model = mockModel([...text("Yes."), finish("stop")]);
    const withFile = {
      ...question,
      parts: [...question.parts, { type: "file", mediaType: "image/png", url: "https://evil.test/x" }],
    };
    await (
      await send({ locale: "en", messages: [question, message("assistant", ""), withFile] })
    ).text();

    const sent = JSON.stringify(model.doStreamCalls[0].prompt.slice(2));
    expect(sent).toContain("Does she know React?");
    expect(sent).not.toContain("evil.test");
    expect(sent).not.toContain("assistant");
  });

  it("reports a refusal as an error", async () => {
    mockModel([finish("content-filter")]);
    const body = await (await send({ locale: "en", messages: [question] })).text();
    expect(body).toContain('"errorText":"refused"');
  });

  it("reports a reply without text as an error", async () => {
    mockModel([finish("length")]);
    const body = await (await send({ locale: "en", messages: [question] })).text();
    expect(body).toContain('"errorText":"unavailable"');
  });

  it.each([
    [429, "rate_limited"],
    [401, "unavailable"],
  ])("hides the details of a %i from the API", async (statusCode, code) => {
    provider.anthropic.mockReturnValue(
      new MockLanguageModelV4({
        doStream: async () => {
          throw new APICallError({
            message: "secret detail",
            url: "https://api.test",
            requestBodyValues: { question: "Does she know React?" },
            statusCode,
            isRetryable: false,
          });
        },
      }),
    );
    const body = await (await send({ locale: "en", messages: [question] })).text();
    expect(body).toContain(`"errorText":"${code}"`);
    expect(body).not.toContain("secret detail");
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toMatch(/secret|React/);
  });

  it.each([
    [429, "rate_limited"],
    [529, "unavailable"],
  ])("reports a %i after the reply has started", async (statusCode, code) => {
    mockModel([
      ...text("She has").slice(0, 2),
      {
        type: "error",
        error: new StreamProviderError({ message: "secret detail", statusCode }),
      },
      finish("error"),
    ]);
    const body = await (await send({ locale: "en", messages: [question] })).text();
    expect(body).toContain('"delta":"She has"');
    expect(body).toContain(`"errorText":"${code}"`);
    expect(body).not.toContain("secret detail");
  });
});
