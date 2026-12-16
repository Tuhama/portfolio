import { textLinkClass } from "@/components/ui/text-link";
import { splitLinks } from "@/lib/chat/links";

/** Chat text with its URLs and email addresses as links. */
export function ChatLinkedText({ text }: { text: string }) {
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
