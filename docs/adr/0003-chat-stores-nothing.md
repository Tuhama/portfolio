# 0003. The chat stores nothing on the server

Status: Accepted · Date: 2026-12-12

## Context

A chat usually keeps conversations in a database so that the model sees earlier questions. Conversations can contain personal data, and the site has no database, no accounts and no cookies.

## Decision

The server keeps no state. The browser holds the conversation and sends it with each question. `parseChatRequest()` in `src/lib/chat/request.ts` rebuilds the messages from plain text only, so the browser can't add system messages, files or tool calls. The route logs token counts and error types, never the questions or answers.

## Options considered

- **Storing conversations in a database.** It would allow reading what visitors ask, but it would mean a database to run, a retention period, a privacy notice and data to protect.
- **Answering each question on its own.** The simplest option, but follow-up questions such as "and before that?" would fail.

## Consequences

- There is no personal data to store, delete or leak, and nothing to run besides the site.
- The browser could send a made-up history. The limits in `src/lib/chat/limits.ts` keep that small: 10 questions per conversation, 500 characters per question and 5,000 characters for the earlier replies.
- A conversation ends when the visitor closes the page.
- Nobody can read what visitors ask. Improving the chat relies on the launch check, `pnpm chat:check`.
