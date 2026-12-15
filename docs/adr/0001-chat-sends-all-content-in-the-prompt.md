# 0001. The chat sends all content in the prompt

Status: Accepted · Date: 2026-12-12

## Context

The chat answers questions about one person. Everything it may state is in three places: the site copy in `messages/en.json`, the CV in `src/content/cv.md` and the project notes in `src/content/projects.md`. Together that is about 7,000 tokens, a small fraction of what the model can read in one request.

## Decision

Every request sends all of it. `loadKnowledge()` in `src/lib/chat/knowledge.ts` builds one text from the three sources, and the system prompt tells the model to answer only from that text. The text is marked for prompt caching, so it has to be identical byte for byte between requests: no dates, request data or environment values go into it.

## Options considered

- **Retrieval (RAG) with a vector database.** Split the content into pieces, store their embeddings and send only the pieces that match the question. It scales to large document collections, but here it would add a database, an embedding step and a way to miss the right piece, all for content that fits in the prompt anyway.
- **Fine-tuning a model on the content.** Slow to update, and the model could still mix up facts. The CV changes more often than that allows.

## Consequences

- Updating what the chat knows means editing the content files. There is no index to rebuild.
- The model can answer questions that combine several sources, such as leadership across two jobs, because it sees everything at once.
- Each request carries about 7,000 input tokens. With caching, the second and later requests read almost all of them from the cache, which is billed at a fraction of the normal input price. Measured on 15 December 2026: 6,922 of about 6,950 input tokens per question came from the cache.
- If the content grows several times larger, this decision should be revisited.
