"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { Sparkles } from "lucide-react";
import { ChatLinkedText } from "@/components/ChatLinkedText";
import { DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { SITE } from "@/lib/site";

/** Shown in the dialog when the panel's code fails to download or to render. */
function ChatFallback() {
  const t = useTranslations("Chat");
  const tA11y = useTranslations("A11y");

  return (
    <DialogContent closeLabel={tA11y("close")} className="text-start">
      <DialogTitle className="flex items-center gap-2 pe-8">
        <Sparkles aria-hidden className="h-4 w-4 shrink-0" />
        {t("title")}
      </DialogTitle>
      <DialogDescription>
        <ChatLinkedText text={t("errors.load", { email: SITE.email })} />
      </DialogDescription>
    </DialogContent>
  );
}

type Props = {
  /** Opening the dialog again tries the panel again. */
  open: boolean;
  children: React.ReactNode;
};

/** Keeps a broken chat from taking the rest of the page down with it. */
export class ChatErrorBoundary extends React.Component<Props, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidUpdate(previous: Props) {
    if (this.state.failed && this.props.open && !previous.open) {
      this.setState({ failed: false });
    }
  }

  render() {
    return this.state.failed ? <ChatFallback /> : this.props.children;
  }
}
