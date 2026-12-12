/**
 * Codes the chat API answers with, either as `{ error }` before the stream
 * starts or as the error text inside it. The panel turns them into copy.
 */
export type ChatErrorCode =
  | "disabled"
  | "forbidden"
  | "invalid_request"
  | "rate_limited"
  | "refused"
  | "unavailable";
