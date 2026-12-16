import { fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ChatProvider } from "@/components/ChatProvider";
import { ChatWidget } from "@/components/ChatWidget";
import { SITE } from "@/lib/site";
import { renderWithIntl } from "@/test/render";
import messages from "../../../messages/en.json";

// The setup file replaces the dialog with a mock that is always open.
vi.unmock("@radix-ui/react-dialog");

// Stands in for a panel whose code failed to download or threw while rendering.
vi.mock("@/components/ChatPanel", () => ({
  ChatPanel: () => {
    throw new Error("chunk failed");
  },
}));

const copy = messages.Chat;

describe("ChatErrorBoundary", () => {
  beforeEach(() => {
    // React logs the caught error; the test expects it.
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("shows the fallback with the email and keeps the page working", async () => {
    renderWithIntl(
      <ChatProvider enabled>
        <main>Page</main>
        <ChatWidget />
      </ChatProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: copy.open }));

    const dialog = within(await screen.findByRole("dialog", { name: copy.title }));
    expect(
      dialog.getByText(/The chat could not load/, { selector: "p" }),
    ).toBeInTheDocument();
    expect(dialog.getByRole("link", { name: SITE.email })).toHaveAttribute(
      "href",
      `mailto:${SITE.email}`,
    );
    expect(screen.getByText("Page")).toBeInTheDocument();
  });
});
