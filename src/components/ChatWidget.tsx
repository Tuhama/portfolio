"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { MessageCircle } from "lucide-react";
import { ChatErrorBoundary } from "@/components/ChatErrorBoundary";
import { Button } from "@/components/ui/button";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import {
  loadChatPanel,
  preloadChatPanel,
  useChatDialog,
} from "@/components/ChatProvider";

// Most visitors never open the chat, so its code is not part of the page.
const ChatPanel = dynamic(() => loadChatPanel().then((module) => module.ChatPanel), {
  ssr: false,
});

export function ChatWidget() {
  const t = useTranslations("Chat");
  const { enabled, open, setOpen } = useChatDialog();
  const [wasOpened, setWasOpened] = React.useState(false);

  // The panel stays mounted after the first use, so closing keeps the conversation.
  if (open && !wasOpened) setWasOpened(true);

  if (!enabled) return null;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          className="fixed bottom-4 end-4 z-30 gap-2 print:hidden"
          // Also covers touch, where it fires as the finger lands, before the click.
          onPointerEnter={preloadChatPanel}
          onFocus={preloadChatPanel}
        >
          <MessageCircle aria-hidden className="h-4 w-4" />
          {t("open")}
        </Button>
      </DialogTrigger>
      {wasOpened && (
        <ChatErrorBoundary open={open}>
          <ChatPanel />
        </ChatErrorBoundary>
      )}
    </Dialog>
  );
}
