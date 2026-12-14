"use client";

import * as React from "react";

type ChatDialog = {
  enabled: boolean;
  open: boolean;
  setOpen: (open: boolean) => void;
};

const ChatDialogContext = React.createContext<ChatDialog>({
  enabled: false,
  open: false,
  setOpen: () => {},
});

export const loadChatPanel = () => import("@/components/ChatPanel");

/**
 * Starts the download when a click is likely. The module loader downloads it
 * only once. A failure is ignored here, because opening the chat tries again.
 */
export function preloadChatPanel() {
  loadChatPanel().catch(() => {});
}

/** Shares the open state between the launcher and the command menu. */
export function ChatProvider({
  enabled,
  children,
}: {
  enabled: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = React.useState(false);
  const value = React.useMemo(() => ({ enabled, open, setOpen }), [enabled, open]);

  return (
    <ChatDialogContext.Provider value={value}>{children}</ChatDialogContext.Provider>
  );
}

export function useChatDialog(): ChatDialog {
  return React.useContext(ChatDialogContext);
}
