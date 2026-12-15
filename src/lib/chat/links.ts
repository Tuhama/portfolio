import { SITE } from "@/lib/site";

type TextSegment = {
  text: string;
  href?: string;
};

// A web address, an email address, or the path of the CV on this site.
const LINK = new RegExp(
  `(https?://[^\\s<>"]+|[\\w.+-]+@[\\w-]+(?:\\.[\\w-]+)+|${SITE.cvHref.replaceAll(".", "\\.")})`,
);
const TRAILING_PUNCTUATION = /[.,;:!?)\]'،؛؟]+$/;

function hrefOf(link: string): string {
  return link.startsWith("http") || link === SITE.cvHref ? link : `mailto:${link}`;
}

/**
 * Splits plain text into text and links. Replies are never rendered as HTML,
 * so this is the only way a link gets into the chat.
 */
export function splitLinks(text: string): TextSegment[] {
  return text
    .split(LINK)
    .flatMap((part, index): TextSegment[] => {
      // split() puts the matches of the capture group at the odd positions.
      if (index % 2 === 0) return [{ text: part }];

      const link = part.replace(TRAILING_PUNCTUATION, "");
      return [
        { text: link === SITE.cvHref ? SITE.cvFilename : link, href: hrefOf(link) },
        { text: part.slice(link.length) },
      ];
    })
    .filter((segment) => segment.text);
}
