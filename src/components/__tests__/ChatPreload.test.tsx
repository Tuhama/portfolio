import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithIntl } from "@/test/render";
import messages from "../../../messages/en.json";

// Runs when the panel's module is imported, which is when a browser downloads it.
const panelLoaded = vi.fn();

async function renderFresh() {
  vi.resetModules();
  vi.doMock("@/components/ChatPanel", () => {
    panelLoaded();
    return { ChatPanel: () => null };
  });
  const { ChatProvider } = await import("@/components/ChatProvider");
  const { ChatWidget } = await import("@/components/ChatWidget");
  const { CommandMenu } = await import("@/components/CommandMenu");
  renderWithIntl(
    <ChatProvider enabled>
      <CommandMenu />
      <ChatWidget />
    </ChatProvider>,
  );
}

// The setup file's dialog mock is always open, so the menu item is there too.
const launcher = () => screen.getByRole("button", { name: messages.Chat.open });
const menuItem = () => screen.getByRole("option", { name: messages.Command.items.chat });

describe("chat panel preload", () => {
  beforeEach(async () => {
    panelLoaded.mockReset();
    await renderFresh();
  }, 30_000);

  it.each([
    ["hovering the launcher", () => fireEvent.pointerEnter(launcher())],
    ["focusing the launcher", () => fireEvent.focus(launcher())],
    ["hovering the menu item", () => fireEvent.pointerEnter(menuItem())],
  ])("starts on %s, before any click", async (_name, act) => {
    expect(panelLoaded).not.toHaveBeenCalled();
    act();
    await waitFor(() => expect(panelLoaded).toHaveBeenCalledOnce());
  });

  it("loads the panel only once", async () => {
    fireEvent.pointerEnter(launcher());
    fireEvent.focus(launcher());
    fireEvent.click(launcher());
    await waitFor(() => expect(panelLoaded).toHaveBeenCalled());
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(panelLoaded).toHaveBeenCalledOnce();
  });
});
