import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import messages from "../../../../messages/en.json";
import { catalog } from "@/lib/catalog";
import { buildKnowledge, loadKnowledge } from "@/lib/chat/knowledge";
import { SITE } from "@/lib/site";

const sources = {
  cv: readFileSync("src/content/cv.md", "utf8"),
  projectNotes: readFileSync("src/content/projects.md", "utf8"),
};

function withLf(text: string): string {
  return text.replace(/\r\n/g, "\n");
}

function between(text: string, tag: string): string {
  return text.split(`<${tag}>`)[1].split(`</${tag}>`)[0];
}

describe("chat knowledge", () => {
  const siteCopy = between(buildKnowledge(sources), "site_copy");

  it.each(catalog.projects)("includes project $key with its links", ({ key, links }) => {
    const project = messages.Projects.items[key];
    expect(siteCopy).toContain(project.title);
    expect(siteCopy).toContain(project.description);
    if (links?.live) expect(siteCopy).toContain(links.live);
    if (links?.github) expect(siteCopy).toContain(links.github);
  });

  it.each(catalog.roles)("includes role $key with its highlights", ({ key }) => {
    const role = messages.Experience.items[key];
    for (const text of [role.role, role.company, role.period, ...role.highlights]) {
      expect(siteCopy).toContain(text);
    }
  });

  it.each(catalog.degrees)("includes degree $key", ({ key }) => {
    const degree = messages.Education.degrees[key];
    expect(siteCopy).toContain(`${degree.title}, ${degree.school}, ${degree.year}`);
  });

  it.each(catalog.skills)("includes every skill in $key", ({ key }) => {
    expect(siteCopy).toContain(messages.Skills.groups[key].items.join(", "));
  });

  it.each(catalog.languages)("includes language $key with its level", ({ key }) => {
    const language = messages.Education.languages[key];
    expect(siteCopy).toContain(`${language.name}: ${language.level}`);
  });

  it("includes the contact details", () => {
    expect(siteCopy).toContain(SITE.email);
    expect(siteCopy).toContain(SITE.linkedin);
    expect(siteCopy).toContain(SITE.github);
  });

  it.each([
    ["cv", sources.cv],
    ["project_notes", sources.projectNotes],
  ])("loads the full %s from disk", async (tag, source) => {
    const text = between(await loadKnowledge(), tag).trim();
    expect(text).toBe(withLf(source).trim());
    expect(text).not.toBe("");
  });

  it("is byte-identical across calls, so the prompt cache keeps matching", async () => {
    expect(await loadKnowledge()).toBe(await loadKnowledge());
  });

  it("does not depend on line endings", () => {
    const lf = { cv: withLf(sources.cv), projectNotes: withLf(sources.projectNotes) };
    const crlf = {
      cv: lf.cv.replace(/\n/g, "\r\n"),
      projectNotes: lf.projectNotes.replace(/\n/g, "\r\n"),
    };
    expect(buildKnowledge(crlf)).toBe(buildKnowledge(lf));
  });
});
