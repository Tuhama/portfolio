import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { ChatProvider } from "@/components/ChatProvider";
import { ChatWidget } from "@/components/ChatWidget";
import { CommandMenu } from "@/components/CommandMenu";
import { CHAT_LIMITS } from "@/lib/chat/limits";
import { SITE } from "@/lib/site";
import { renderWithIntl } from "@/test/render";
import messages from "../../../messages/en.json";

// The setup file replaces the dialog with a mock that is always open.
vi.unmock("@radix-ui/react-dialog");

const copy = messages.Chat;
const fetchMock = vi.fn<typeof fetch>();

function streamOf(...chunks: object[]): Response {
  const events = chunks.map((chunk) => `data: ${JSON.stringify(chunk)}\n\n`);
  return new Response([...events, "data: [DONE]\n\n"].join(""), {
    headers: { "content-type": "text/event-stream" },
  });
}

function reply(...deltas: string[]): Response {
  return streamOf(
    { type: "start" },
    { type: "text-start", id: "0" },
    ...deltas.map((delta) => ({ type: "text-delta", id: "0", delta })),
    { type: "text-end", id: "0" },
    { type: "finish" },
  );
}

async function openChat() {
  renderWithIntl(
    <ChatProvider enabled>
      <ChatWidget />
    </ChatProvider>,
  );
  fireEvent.click(screen.getByRole("button", { name: copy.open }));
  return within(await screen.findByRole("dialog", { name: copy.title }));
}

describe("ChatWidget", () => {
  // The panel loads on demand. A slow first import must not use up the time of a test.
  beforeAll(async () => {
    await import("@/components/ChatPanel");
  }, 30_000);

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("renders nothing when the chat is disabled", () => {
    renderWithIntl(
      <ChatProvider enabled={false}>
        <ChatWidget />
      </ChatProvider>,
    );
    expect(screen.queryByRole("button", { name: copy.open })).toBeNull();
  });

  it("opens with the disclaimer and focuses the question field", async () => {
    const dialog = await openChat();
    expect(dialog.getByText(/sent to Anthropic/)).toBeInTheDocument();
    expect(dialog.getByRole("textbox")).toHaveFocus();
  });

  it("closes with Escape, returns the focus and keeps the conversation", async () => {
    fetchMock.mockResolvedValueOnce(reply("English."));
    const dialog = await openChat();
    fireEvent.click(dialog.getByRole("button", { name: copy.suggestions.languages }));
    await dialog.findByText("English.", { selector: "[dir=auto]" });

    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    const launcher = screen.getByRole("button", { name: copy.open });
    await waitFor(() => expect(launcher).toHaveFocus());

    fireEvent.click(launcher);
    expect(await screen.findByText("English.", { selector: "[dir=auto]" })).toBeVisible();
  });

  it("sends a suggestion with the locale and shows the reply with links", async () => {
    fetchMock.mockResolvedValueOnce(reply("Email ", "a@example.test", " to ask."));
    const dialog = await openChat();
    fireEvent.click(dialog.getByRole("button", { name: copy.suggestions.bpro }));

    expect(await dialog.findByRole("link", { name: "a@example.test" })).toHaveAttribute(
      "href",
      "mailto:a@example.test",
    );
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/chat");
    expect(JSON.parse(String(init?.body))).toMatchObject({
      locale: "en",
      messages: [{ role: "user", parts: [{ type: "text", text: copy.suggestions.bpro }] }],
    });
    await waitFor(() =>
      expect(dialog.getByRole("status")).toHaveTextContent("Email a@example.test to ask."),
    );
  });

  it("sends with Enter, but not with Shift+Enter", async () => {
    fetchMock.mockResolvedValueOnce(reply("Yes."));
    const dialog = await openChat();
    const field = dialog.getByRole("textbox");
    fireEvent.change(field, { target: { value: "React?" } });
    fireEvent.keyDown(field, { key: "Enter", shiftKey: true });
    expect(fetchMock).not.toHaveBeenCalled();
    fireEvent.keyDown(field, { key: "Enter" });
    expect(await dialog.findByText("React?")).toBeInTheDocument();
    expect(field).toHaveValue("");
    await dialog.findByText("Yes.", { selector: "[dir=auto]" });
  });

  it("shows the rate limit message for a 429 and can try again", async () => {
    fetchMock.mockResolvedValueOnce(new Response("Too Many Requests", { status: 429 }));
    const dialog = await openChat();
    fireEvent.click(dialog.getByRole("button", { name: copy.suggestions.bpro }));
    expect(await dialog.findByRole("alert")).toHaveTextContent(copy.errors.rate_limited);

    fetchMock.mockResolvedValueOnce(reply("An ERP."));
    fireEvent.click(dialog.getByRole("button", { name: copy.retry }));
    await dialog.findByText("An ERP.", { selector: "[dir=auto]" });
    expect(dialog.queryByRole("alert")).toBeNull();
    expect(dialog.getAllByText(copy.suggestions.bpro)).toHaveLength(1);
  });

  it.each([
    ["rate_limited", copy.errors.rate_limited, true],
    ["refused", copy.errors.refused, false],
    ["unavailable", "Something went wrong.", true],
    ["An unexpected detail", "Something went wrong.", true],
  ])("shows copy for the stream error %s", async (errorText, text, canRetry) => {
    fetchMock.mockResolvedValueOnce(streamOf({ type: "start" }, { type: "error", errorText }));
    const dialog = await openChat();
    fireEvent.click(dialog.getByRole("button", { name: copy.suggestions.bpro }));
    const alert = await dialog.findByRole("alert");
    expect(alert).toHaveTextContent(text);
    expect(alert).not.toHaveTextContent("unexpected detail");
    expect(Boolean(dialog.queryByRole("button", { name: copy.retry }))).toBe(canRetry);
  });

  it("can stop a reply", async () => {
    let signal: AbortSignal | null | undefined;
    fetchMock.mockImplementationOnce((_url, init) => {
      signal = init?.signal;
      return new Promise((_resolve, reject) => {
        signal?.addEventListener("abort", () => reject(signal?.reason));
      });
    });
    const dialog = await openChat();
    fireEvent.click(dialog.getByRole("button", { name: copy.suggestions.bpro }));
    fireEvent.click(await dialog.findByRole("button", { name: copy.stop }));
    expect(await dialog.findByRole("button", { name: copy.send })).toBeInTheDocument();
    expect(signal?.aborted).toBe(true);
    expect(dialog.queryByRole("alert")).toBeNull();
  });

  it("offers a new chat at the question limit", async () => {
    fetchMock.mockImplementation(async () => reply("Answer."));
    const dialog = await openChat();
    const field = dialog.getByRole("textbox");

    for (let turn = 1; turn <= CHAT_LIMITS.maxTurns; turn += 1) {
      fireEvent.change(field, { target: { value: `Question ${turn}` } });
      fireEvent.keyDown(field, { key: "Enter" });
      await waitFor(() =>
        expect(dialog.getAllByText("Answer.", { selector: "[dir=auto]" })).toHaveLength(turn),
      );
      await dialog.findByRole("button", { name: copy.send });
    }

    expect(field).toBeDisabled();
    const restart = await dialog.findByRole("button", { name: copy.restart });
    await waitFor(() => expect(restart).toHaveFocus());
    const limitText = copy.limit.replace("{email}", SITE.email);
    expect(dialog.getByRole("status")).toHaveTextContent(`Answer. ${limitText}`);

    fireEvent.click(restart);
    expect(
      await dialog.findByRole("button", { name: copy.suggestions.bpro }),
    ).toBeInTheDocument();
    expect(field).toBeEnabled();
    await waitFor(() => expect(field).toHaveFocus());
  });

  it("focuses the new chat button when it opens at the limit", async () => {
    fetchMock.mockImplementation(async () => reply("Answer."));
    const dialog = await openChat();
    const field = dialog.getByRole("textbox");
    for (let turn = 1; turn <= CHAT_LIMITS.maxTurns; turn += 1) {
      fireEvent.change(field, { target: { value: `Question ${turn}` } });
      fireEvent.keyDown(field, { key: "Enter" });
      await dialog.findByRole("button", { name: copy.send });
      await waitFor(() =>
        expect(dialog.getAllByText("Answer.", { selector: "[dir=auto]" })).toHaveLength(turn),
      );
    }

    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    fireEvent.click(screen.getByRole("button", { name: copy.open }));
    const reopened = within(await screen.findByRole("dialog", { name: copy.title }));
    await waitFor(() =>
      expect(reopened.getByRole("button", { name: copy.restart })).toHaveFocus(),
    );
  });

  it.each([true, false])("is in the command menu only when enabled: %s", async (enabled) => {
    renderWithIntl(
      <ChatProvider enabled={enabled}>
        <CommandMenu />
        <ChatWidget />
      </ChatProvider>,
    );
    fireEvent.keyDown(document, { key: "k", ctrlKey: true });
    const item = () => screen.queryByRole("option", { name: messages.Command.items.chat });
    await screen.findByRole("option", { name: messages.Command.items.home });
    if (!enabled) return expect(item()).toBeNull();

    fireEvent.click(item()!);
    expect(await screen.findByRole("dialog", { name: copy.title })).toBeInTheDocument();
  });
});
