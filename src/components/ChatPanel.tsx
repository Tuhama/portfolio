"use client";

import * as React from "react";
import { useChat } from "@ai-sdk/react";
import { APICallError, DefaultChatTransport, isTextUIPart, type UIMessage } from "ai";
import { useLocale, useTranslations } from "next-intl";
import { Send, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { textLinkClass } from "@/components/ui/text-link";
import { Textarea } from "@/components/ui/textarea";
import type { ChatErrorCode } from "@/lib/chat/errors";
import { CHAT_LIMITS } from "@/lib/chat/limits";
import { splitLinks } from "@/lib/chat/links";
import { SITE } from "@/lib/site";
import { cn } from "@/lib/utils";

const SUGGESTIONS = ["bpro", "languages", "relocation"] as const;

type VisibleError = Extract<ChatErrorCode, "rate_limited" | "refused" | "unavailable">;

/** The firewall answers with a plain 429; the route puts its codes in the stream. */
function toVisibleError(error: Error): VisibleError {
  if (APICallError.isInstance(error)) {
    return error.statusCode === 429 ? "rate_limited" : "unavailable";
  }
  return error.message === "rate_limited" || error.message === "refused"
    ? error.message
    : "unavailable";
}

function textOf(message: UIMessage | undefined): string {
  return message?.parts.filter(isTextUIPart).map((part) => part.text).join("") ?? "";
}

function LinkedText({ text }: { text: string }) {
  return splitLinks(text).map(({ text: label, href }, index) =>
    href ? (
      <a
        key={index}
        href={href}
        dir="ltr"
        className={textLinkClass}
        {...(!href.startsWith("mailto:") && {
          target: "_blank",
          rel: "noopener noreferrer",
        })}
      >
        {label}
      </a>
    ) : (
      label
    ),
  );
}

export function ChatPanel() {
  const t = useTranslations("Chat");
  const tA11y = useTranslations("A11y");
  const locale = useLocale();
  const [input, setInput] = React.useState("");
  const inputRef = React.useRef<HTMLTextAreaElement>(null);
  const logRef = React.useRef<HTMLDivElement>(null);
  const [transport] = React.useState(
    () => new DefaultChatTransport({ api: "/api/chat", body: { locale } }),
  );
  const { messages, status, error, sendMessage, regenerate, stop, setMessages, clearError } =
    useChat({ transport, throttle: 50 });

  const isBusy = status === "submitted" || status === "streaming";
  const visibleError = error && toVisibleError(error);
  const questions = messages.filter((message) => message.role === "user").length;
  const isAtLimit = questions >= CHAT_LIMITS.maxTurns;
  const lastMessage = messages.at(-1);
  const lastReply = lastMessage?.role === "assistant" ? textOf(lastMessage) : "";

  const ask = (question: string) => {
    const text = question.trim();
    if (!text || isBusy || isAtLimit) return;
    void sendMessage({ text });
    setInput("");
    // The log is reversed (see below), so 0 is the newest message.
    if (logRef.current) logRef.current.scrollTop = 0;
  };

  const restart = () => {
    setMessages([]);
    clearError();
    inputRef.current?.focus();
  };

  return (
    <DialogContent
      placement="corner"
      closeLabel={tA11y("close")}
      onOpenAutoFocus={(event) => {
        // On a touch screen the keyboard would cover the suggested questions.
        if (!window.matchMedia("(pointer: fine)").matches) return;
        event.preventDefault();
        inputRef.current?.focus();
      }}
    >
      <div className="space-y-2 border-b border-border p-4 pe-12 text-start">
        <DialogTitle>{t("title")}</DialogTitle>
        <DialogDescription className="text-xs">
          <LinkedText text={t("disclaimer", { email: SITE.email })} />
        </DialogDescription>
      </div>

      {/* Reversed, so the browser keeps the newest text in view while it streams. */}
      <div
        ref={logRef}
        role="log"
        aria-live="off"
        aria-label={t("title")}
        tabIndex={0}
        className="flex min-h-0 flex-1 flex-col-reverse overflow-y-auto p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
      >
        <div className="mb-auto space-y-4 text-start text-sm">
          {messages.length === 0 && (
            <ul className="space-y-2">
              {SUGGESTIONS.map((key) => (
                <li key={key}>
                  <Button
                    variant="outline"
                    className="w-full justify-start"
                    onClick={() => ask(t(`suggestions.${key}`))}
                  >
                    {t(`suggestions.${key}`)}
                  </Button>
                </li>
              ))}
            </ul>
          )}
          {messages.map((message) => {
            const text = textOf(message);
            const isVisitor = message.role === "user";
            if (!text) return null;
            return (
              <div
                key={message.id}
                className={cn(
                  "whitespace-pre-wrap wrap-anywhere",
                  isVisitor && "ms-8 rounded-md bg-muted px-3 py-2",
                )}
              >
                <span className="sr-only">{t(isVisitor ? "you" : "assistant")}: </span>
                <div dir="auto">
                  {isVisitor ? text : <LinkedText text={text} />}
                </div>
              </div>
            );
          })}
          {isBusy && !lastReply && (
            <p aria-hidden className="text-muted-foreground">
              {t("thinking")}
            </p>
          )}
          {visibleError && (
            <div role="alert" className="space-y-2 border-s-2 border-destructive ps-3">
              <p>
                <LinkedText text={t(`errors.${visibleError}`, { email: SITE.email })} />
              </p>
              {visibleError !== "refused" && (
                <Button variant="outline" size="sm" onClick={() => void regenerate()}>
                  {t("retry")}
                </Button>
              )}
            </div>
          )}
          {isAtLimit && !isBusy && (
            <div className="space-y-2 border-t border-border pt-4">
              <p>
                <LinkedText text={t("limit", { email: SITE.email })} />
              </p>
              <Button variant="outline" size="sm" onClick={restart}>
                {t("restart")}
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Announces each reply once, when it is complete, instead of every word. */}
      <p role="status" className="sr-only">
        {isBusy ? t("thinking") : !error && lastReply}
      </p>

      <form
        className="flex items-end gap-2 border-t border-border p-4"
        onSubmit={(event) => {
          event.preventDefault();
          ask(input);
          inputRef.current?.focus();
        }}
      >
        <Textarea
          ref={inputRef}
          rows={2}
          // "auto" reads an empty field as left-to-right, which breaks the Arabic placeholder.
          dir={input ? "auto" : undefined}
          value={input}
          maxLength={CHAT_LIMITS.maxMessageLength}
          disabled={isAtLimit}
          aria-label={t("placeholder")}
          placeholder={t("placeholder")}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
            event.preventDefault();
            ask(input);
          }}
        />
        {/* Separate keys: a reused button would turn into "Send" mid-click and submit. */}
        {isBusy ? (
          <Button
            key="stop"
            type="button"
            variant="outline"
            size="icon"
            className="shrink-0"
            aria-label={t("stop")}
            onClick={() => {
              void stop();
              inputRef.current?.focus();
            }}
          >
            <Square aria-hidden className="h-4 w-4" />
          </Button>
        ) : (
          <Button
            key="send"
            type="submit"
            variant="outline"
            size="icon"
            className="shrink-0"
            aria-label={t("send")}
            disabled={isAtLimit || !input.trim()}
          >
            <Send aria-hidden className="h-4 w-4 rtl:-scale-x-100" />
          </Button>
        )}
      </form>
    </DialogContent>
  );
}
