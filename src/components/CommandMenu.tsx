"use client";

import * as React from "react";
import { DialogTitle } from "@radix-ui/react-dialog";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { preloadChatPanel, useChatDialog } from "@/components/ChatProvider";
import { useTheme } from "next-themes";
import { useRouter } from "@/i18n/routing";
import { useTranslations } from "next-intl";
import { Monitor, Moon, Sun } from "lucide-react";

const DEFAULT_SHORTCUT = "Ctrl+K";

function getShortcutLabel() {
  const isMac = /Mac|iPhone|iPad|iPod/.test(navigator.userAgent);
  return isMac ? "⌘K" : DEFAULT_SHORTCUT;
}

// The user agent never changes, so there is nothing to subscribe to.
const subscribeToShortcut = () => () => {};
const getServerShortcutLabel = () => DEFAULT_SHORTCUT;

export function CommandMenu() {
  const t = useTranslations("Command");
  const { setTheme } = useTheme();
  const chat = useChatDialog();
  const [open, setOpen] = React.useState(false);
  const shortcut = React.useSyncExternalStore(
    subscribeToShortcut,
    getShortcutLabel,
    getServerShortcutLabel,
  );
  const router = useRouter();

  React.useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((isOpen) => !isOpen);
      }
    };

    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  const goTo = (hashPath: string) => {
    setOpen(false);
    router.push(hashPath);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="hidden h-10 items-center gap-2 rounded-md border border-border bg-background px-3 text-xs text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background md:inline-flex"
      >
        {t.rich("hint", {
          shortcut: () => (
            <kbd className="pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium opacity-100">
              <span className="text-xs">{shortcut}</span>
            </kbd>
          ),
        })}
      </button>
      <CommandDialog open={open} onOpenChange={setOpen}>
        <DialogTitle className="sr-only">{t("title")}</DialogTitle>
        <CommandInput placeholder={t("placeholder")} />
        <CommandList>
          <CommandEmpty>{t("empty")}</CommandEmpty>
          <CommandGroup heading={t("groups.suggestions")}>
            <CommandItem onSelect={() => goTo("/")}>
              <span>{t("items.home")}</span>
            </CommandItem>
            <CommandItem onSelect={() => goTo("/#experience")}>
              <span>{t("items.experience")}</span>
            </CommandItem>
            <CommandItem onSelect={() => goTo("/#skills")}>
              <span>{t("items.skills")}</span>
            </CommandItem>
            <CommandItem onSelect={() => goTo("/#projects")}>
              <span>{t("items.projects")}</span>
            </CommandItem>
            <CommandItem onSelect={() => goTo("/#contact")}>
              <span>{t("items.contact")}</span>
            </CommandItem>
            {chat.enabled && (
              <CommandItem
                onPointerEnter={preloadChatPanel}
                onSelect={() => {
                  setOpen(false);
                  chat.setOpen(true);
                }}
              >
                <span>{t("items.chat")}</span>
              </CommandItem>
            )}
          </CommandGroup>
          <CommandSeparator />
          <CommandGroup heading={t("groups.theme")}>
            <CommandItem
              onSelect={() => {
                setTheme("light");
                setOpen(false);
              }}
            >
              <Sun className="me-2 h-4 w-4" />
              <span>{t("items.light")}</span>
            </CommandItem>
            <CommandItem
              onSelect={() => {
                setTheme("dark");
                setOpen(false);
              }}
            >
              <Moon className="me-2 h-4 w-4" />
              <span>{t("items.dark")}</span>
            </CommandItem>
            <CommandItem
              onSelect={() => {
                setTheme("system");
                setOpen(false);
              }}
            >
              <Monitor className="me-2 h-4 w-4" />
              <span>{t("items.system")}</span>
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </>
  );
}
