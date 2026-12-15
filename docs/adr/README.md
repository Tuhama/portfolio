# Architecture decision records

Short notes on decisions that shaped the code, with the options we weighed and what each decision costs. A record is not edited once accepted. When a decision changes, a new record replaces it and the old one is marked as superseded.

| No.                                                  | Decision                                          | Status   |
| ---------------------------------------------------- | ------------------------------------------------- | -------- |
| [0001](0001-chat-sends-all-content-in-the-prompt.md) | The chat sends all content in the prompt          | Accepted |
| [0002](0002-chat-uses-the-vercel-ai-sdk.md)          | The chat uses the Vercel AI SDK                   | Accepted |
| [0003](0003-chat-stores-nothing.md)                  | The chat stores nothing on the server             | Accepted |
| [0004](0004-chat-cost-and-abuse-protection.md)       | The chat limits cost and abuse in layers          | Accepted |
| [0005](0005-chat-uses-an-api-key.md)                 | The chat uses an API key, not identity federation | Accepted |
| [0006](0006-chat-uses-haiku-at-low-effort.md)        | The chat uses Claude Haiku 5.5 at low effort      | Accepted |

To add a record, copy the headings of an existing one and take the next number.
