import { describe, expect, it } from "vitest";
import { splitLinks } from "@/lib/chat/links";
import { SITE } from "@/lib/site";

describe("splitLinks", () => {
  it("leaves plain text alone", () => {
    expect(splitLinks("8 years of React.")).toEqual([{ text: "8 years of React." }]);
  });

  it("links addresses without the punctuation after them", () => {
    expect(splitLinks(`Email ${SITE.email}. Or see ${SITE.linkedin}, please`)).toEqual([
      { text: "Email " },
      { text: SITE.email, href: `mailto:${SITE.email}` },
      { text: ". Or see " },
      { text: SITE.linkedin, href: SITE.linkedin },
      { text: "," },
      { text: " please" },
    ]);
  });

  it("shows the CV path as its file name", () => {
    expect(splitLinks(SITE.cvHref)).toEqual([
      { text: SITE.cvFilename, href: SITE.cvHref },
    ]);
  });

  it.each(["javascript:alert(1)", "<a href='x'>x</a>", "/other/file.pdf"])(
    "does not link %s",
    (text) => {
      expect(splitLinks(text)).toEqual([{ text }]);
    },
  );
});
