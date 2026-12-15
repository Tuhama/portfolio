# 0005. The chat uses an API key, not identity federation

Status: Accepted · Date: 2026-12-14

## Context

The route needs a credential to call the Claude API. The Claude Console offers an API key, which is a long-lived secret, or workload identity federation, where Vercel gives the function a short-lived token that Anthropic exchanges for temporary access.

## Decision

Use an API key in the `ANTHROPIC_API_KEY` environment variable: in `.env.local` for development, which Git ignores, and as a Sensitive variable in the Vercel project for deployments. The key is created in the chat's own workspace, so the workspace's spend limit applies to it.

## Options considered

- **Workload identity federation.** No secret is stored, so there is nothing to leak or rotate. It needs a service account and a federation rule in the Console, an extra package and a change to how the provider is created. The `@ai-sdk/anthropic` provider supports it through `authToken`.

## Consequences

- If the key leaks, the damage is limited by the workspace's spend limit and prepaid credit. To recover, delete the key in the Console, add a new one in Vercel and redeploy.
- The key is read only on the server and is never sent to the browser.
- If the key has an expiry date, the chat stops working on that date until a new key is added.
- Switching to federation later changes how the provider is created in the route, and nothing else. It would make sense once the site has more than one person or a larger budget.
