/** Request limits for the chat. Kept apart from the prompt so client code can import them. */
export const CHAT_LIMITS = {
  maxTurns: 10,
  maxMessageLength: 500,
  maxOutputTokens: 1024,
} as const;
