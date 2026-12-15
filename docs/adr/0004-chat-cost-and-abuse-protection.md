# 0004. The chat limits cost and abuse in layers

Status: Accepted · Date: 2026-12-12

## Context

Every question costs money, and the chat is open to anyone on the internet, without an account. A script could send thousands of questions, or someone could try to use the chat as a free general-purpose assistant.

## Decision

Several independent limits, so that one failing doesn't leave the cost open:

1. **Switch:** the route answers 404 unless `CHAT_ENABLED` is `true`, and the launcher is hidden.
2. **Same origin:** the route answers 403 when the request's `Origin` doesn't match the site.
3. **Request size:** 10 questions, 500 characters per question and 1,024 output tokens per answer, set in `src/lib/chat/limits.ts`.
4. **Scope:** the prompt answers only questions about the portfolio and declines everything else in one sentence.
5. **Rate:** a Vercel Firewall rule allows 10 requests per minute for each IP address on `/api/chat`.
6. **Money:** the API key belongs to a Claude Console workspace used only by this site, with its own monthly spend limit, on prepaid credit without automatic top-up.

## Options considered

- **A sign-in or CAPTCHA before chatting.** It would stop most scripts, but recruiters would leave before asking anything.
- **A rate limit in the app.** It would need shared storage, such as Redis, because Vercel runs several copies of the function. The firewall does this without code.

## Consequences

- The worst case is limited by the spend limit and the prepaid credit, not by anything the visitor sends.
- The origin check stops other sites from calling the chat from a browser, but not a script that sets its own `Origin` header. The rate limit and the spend limit cover that case.
- When the money runs out, the API refuses requests and the chat shows its error message. The rest of the site keeps working.
- Two of the six layers live outside the code, in Vercel and the Claude Console, and the README lists them.
