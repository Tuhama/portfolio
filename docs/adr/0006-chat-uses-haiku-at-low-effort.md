# 0006. The chat uses Claude Haiku 5.5 at low effort

Status: Accepted · Date: 2026-12-15

## Context

The chat answers short questions from a fixed text of about 7,000 tokens, in English, Arabic and German. Every answer costs money, and visitors expect it to start quickly. A wrong fact about a candidate does more harm than a plain answer, so quality is measured, not assumed: `pnpm chat:check` asks 20 questions and a person checks each answer against the sources.

## Decision

Use `claude-haiku-5-5` with effort `low` and at most 1,024 output tokens, set in `src/app/api/chat/route.ts`. Rules in the system prompt fix the mistakes the launch check finds. A larger model is the next step only if the rules don't help.

## Options considered

- **Claude Sonnet 5.5.** Stronger at reasoning, at 20 times Haiku's price per token: $2 instead of $0.10 per million input tokens, and $10 instead of $0.50 per million output tokens.
- **Haiku at a higher effort.** More thinking per answer and a slower start, for questions that mostly need the right sentence found in the text.

## Consequences

- The first launch check, on 15 December 2026, found one false fact: the chat said Tuhama wrote Stromblick's code, while the project notes say Claude writes it and she directs and reviews the work. It also gave her Arabic name two different spellings, said an exam taken was scheduled, and once used Markdown. New prompt rules fixed all of these, and in the second run every fact matched the sources.
- One run of the 20 questions cost less than a cent.
- Small wording slips remain, such as a misspelled German genitive. They are not false facts and don't block the launch.
- Changing the model is one line. After any change to the model, the prompt or the content, run `pnpm chat:check` again and read the answers.
