/** Request limits for the chat. Kept apart from the prompt so client code can import them. */
export const CHAT_LIMITS = {
  /** Questions a visitor can ask in one conversation. */
  maxTurns: 10,
  maxMessageLength: 500,
  /** Earlier replies come back from the browser, so they need a cap too. */
  maxReplyLength: 5000,
  /** Includes the model's thinking, not only the visible reply. */
  maxOutputTokens: 1024,
} as const;
