# 0002. The chat uses the Vercel AI SDK

Status: Accepted · Date: 2026-12-12

## Context

The answer should appear word by word while the model writes it, so the server has to stream it and the browser has to show each piece as it arrives. The browser also has to keep the conversation, show errors and let the visitor stop or retry an answer.

## Decision

Use the Vercel AI SDK: `streamText` with the `@ai-sdk/anthropic` provider in `src/app/api/chat/route.ts`, and the `useChat` hook from `@ai-sdk/react` in `src/components/ChatPanel.tsx`. The server returns the SDK's UI message stream, and `useChat` reads it.

## Options considered

- **Anthropic's own SDK on the server.** It is the most direct way to call Claude. The route would then need its own streaming format, and the panel its own code to read the stream and keep the message list.
- **Calling the API with `fetch`.** The same work as above, plus parsing the API's server-sent events by hand.

## Consequences

- Streaming, the message list, stop and retry come from the SDK, so the chat code stays small.
- Model options, such as effort and cache control, go through the SDK's `providerOptions`. A new API feature can be used only once the provider supports it.
- Switching to another provider would mostly mean changing the model line, but the prompt and the launch check would have to be tested again.
- The SDK changes quickly between major versions, so updates need reading its migration notes.
