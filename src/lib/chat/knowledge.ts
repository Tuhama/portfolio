import { readFile } from "node:fs/promises";
import { join } from "node:path";
import messages from "../../../messages/en.json";
import { catalog } from "@/lib/catalog";
import { SITE } from "@/lib/site";

type Sources = {
  cv: string;
  projectNotes: string;
};

function readContent(file: string): Promise<string> {
  return readFile(join(process.cwd(), "src/content", file), "utf8");
}

// Git may check the files out with CRLF on Windows.
function normalize(text: string): string {
  return text.replace(/\r\n/g, "\n").trim();
}

function section(title: string, ...blocks: string[]): string {
  return [`## ${title}`, ...blocks].join("\n\n");
}

function bullets(items: readonly string[]): string {
  return items.map((item) => `- ${item}`).join("\n");
}

function roles(): string[] {
  return catalog.roles.map(({ key }) => {
    const role = messages.Experience.items[key];
    return [
      `### ${role.role}`,
      role.company,
      role.period,
      role.description,
      bullets(role.highlights),
      `Technologies: ${role.tags.join(", ")}`,
    ].join("\n");
  });
}

function projects(): string[] {
  return catalog.projects.map(({ key, links }) => {
    const project = messages.Projects.items[key];
    return [
      `### ${project.title}`,
      project.description,
      `Technologies: ${project.tags.join(", ")}`,
      links?.live && `Live: ${links.live}`,
      links?.github && `Source code: ${links.github}`,
    ]
      .filter(Boolean)
      .join("\n");
  });
}

function skills(): string {
  return bullets(
    catalog.skills.map(({ key }) => {
      const group = messages.Skills.groups[key];
      return `${group.title}: ${group.items.join(", ")}`;
    }),
  );
}

function degrees(): string {
  return bullets(
    catalog.degrees.map(({ key, thesis }) => {
      const degree = messages.Education.degrees[key];
      const line = `${degree.title}, ${degree.school}, ${degree.year}`;
      return thesis ? `${line}. ${messages.Education.thesis}` : line;
    }),
  );
}

function languages(): string {
  return bullets(
    catalog.languages.map(({ key }) => {
      const language = messages.Education.languages[key];
      return `${language.name}: ${language.level}`;
    }),
  );
}

function siteCopy(): string {
  return [
    `# ${SITE.name}`,
    messages.Hero.subtitle,
    messages.Hero.badge,
    messages.Hero.description,
    section(messages.Experience.title, messages.Experience.description, ...roles()),
    section(messages.Projects.title, messages.Projects.description, ...projects()),
    section(messages.Skills.title, messages.Skills.description, skills()),
    section(messages.Education.degreesTitle, messages.Education.description, degrees()),
    section(messages.Education.languagesTitle, languages()),
    section(
      "Contact",
      messages.Contact.description,
      bullets([
        `${messages.Contact.email}: ${SITE.email}`,
        `${messages.Contact.linkedin}: ${SITE.linkedin}`,
        `${messages.Contact.github}: ${SITE.github}`,
        `CV (PDF): ${SITE.cvHref}`,
      ]),
    ),
  ].join("\n\n");
}

/**
 * Everything the chatbot may state as fact. The output must be byte-identical
 * between requests, because prompt caching matches on the exact prefix: no
 * dates, request data or environment values in here.
 */
export function buildKnowledge({ cv, projectNotes }: Sources): string {
  return [
    `<site_copy>\n${siteCopy()}\n</site_copy>`,
    `<cv>\n${normalize(cv)}\n</cv>`,
    `<project_notes>\n${normalize(projectNotes)}\n</project_notes>`,
  ].join("\n\n");
}

export async function loadKnowledge(): Promise<string> {
  const [cv, projectNotes] = await Promise.all([
    readContent("cv.md"),
    readContent("projects.md"),
  ]);
  return buildKnowledge({ cv, projectNotes });
}
