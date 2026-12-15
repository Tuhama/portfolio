import { describe, expect, it } from "vitest";
import { Locale } from "@/i18n/locales";
import { buildSystemPrompt, localePrompt } from "@/lib/chat/prompt";
import { SITE } from "@/lib/site";

describe("chat prompt", () => {
  it("puts the knowledge after the rules and names the fallback contact", () => {
    const prompt = buildSystemPrompt("<cv>facts</cv>");
    expect(prompt.endsWith("<cv>facts</cv>")).toBe(true);
    expect(prompt).toContain(SITE.email);
  });

  it.each([
    [Locale.English, "English"],
    [Locale.Arabic, "Arabic"],
    [Locale.Deutsch, "German"],
  ])("asks for replies in the language of %s", (locale, language) => {
    expect(localePrompt(locale)).toContain(`Reply in ${language}`);
  });

  it("gives the Arabic spelling of her name only to Arabic replies", () => {
    expect(localePrompt(Locale.Arabic)).toContain(SITE.nameArabic);
    expect(localePrompt(Locale.English)).not.toContain(SITE.nameArabic);
    expect(buildSystemPrompt("")).not.toContain(SITE.nameArabic);
  });
});
