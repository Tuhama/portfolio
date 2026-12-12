# Portfolio

Personal site for Tuhama Qlyshi. One page per locale: English at `/`, Arabic at `/ar`, German at `/de`. Sections are `#experience`, `#skills`, `#projects`, `#education`, and `#contact`.

## Content

- User-facing copy lives in `messages/en.json`, `messages/ar.json`, and `messages/de.json`. Add the same keys to all three. `en.json` is the source; do not leave a locale missing a key.
- Do not hardcode names, job titles, project blurbs, or nav labels in components.
- Identity and external URLs (`name`, email, GitHub, LinkedIn, CV) live in `src/lib/site.ts`.
- Which projects, roles, skill groups, degrees, and languages exist, plus project images and links, lives in `src/lib/catalog.ts`. A new message key under `Projects.items`, `Experience.items`, `Skills.groups`, `Education.degrees`, or `Education.languages` must be added to that catalog. The `complete()` helper fails the typecheck when a key is missing.
- `src/content/cv.md` is a plain-text copy of the CV PDF in `public/assets/docs`, used by the chatbot. When the PDF changes, update `cv.md` in the same PR. Copy the wording exactly and keep the link targets.
- `src/content/projects.md` holds extra project facts for the chatbot, taken from the project READMEs and decision records on GitHub. Add only facts those sources state, and leave out details that change often, such as versions and model names.
- Do not invent biography, employers, or projects. Edit only copy the user supplied.

## i18n and layout

- In-app links and navigation use `Link`, `useRouter`, `usePathname`, and `redirect` from `@/i18n/routing`. `next/link` and `next/navigation` are only for APIs that have no next-intl equivalent, such as `notFound`.
- English has no locale prefix (`localePrefix: "as-needed"`). Do not force `/en`.
- Arabic sets `dir="rtl"` and loads Noto Sans Arabic. New layout uses logical Tailwind utilities (`ms`, `me`, `ps`, `pe`, `start`, `end`, `text-start`) so it mirrors in Arabic.
- Server Components are the default. Add `"use client"` only for state, effects, or browser APIs.

## Code

- Import app code with the `@/` alias (`@/components/...`, `@/lib/...`).
- Shared primitives are in `src/components/ui`. Merge class names with `cn` from `@/lib/utils`.
- Page metadata goes through `pageMetadata` in `@/lib/metadata` and the `Metadata` message namespace.
- New scripts must work with the Content-Security-Policy nonce set in `src/proxy.ts`.

## Design

- How the page may look: `.cursor/rules/visual-language.mdc`.
- Where tokens live: `.cursor/rules/design-tokens.mdc`.
- How sections use primitives: `.cursor/rules/component-styling.mdc`.
- A restyle follows `.cursor/skills/restyle-portfolio/SKILL.md`.

## Checks

- After a behavior change, run `pnpm test:unit`. Component tests render with `renderWithIntl` from `@/test/render`.
- Message key parity is already tested. A catalog or locale change should keep `pnpm test:unit` passing.
- Import boundaries are enforced by dependency-cruiser (`.dependency-cruiser.cjs`). After adding or moving imports, run `pnpm arch:check`. Fix the import rather than loosening a rule; a rule change needs a reason in its `comment`.
- `pnpm build` and `pnpm dev` render the import graph to `public/architecture/dependency-graph.svg` (gitignored). `pnpm arch:graph` renders it on its own.

## Commits

- Commit messages and PR titles follow Conventional Commits: `type(scope): summary`.
- Types: `feat`, `fix`, `refactor`, `perf`, `style`, `docs`, `test`, `build`, `ci`, `chore`, `revert`. Scope is optional and names the area, such as `hero`, `i18n`, `content`, `cv`.
- Summary in imperative mood, lowercase after the colon, no trailing period, header at most 72 characters. Put details in the body.
- `commitlint` enforces this in the `commit-msg` hook and in CI. Never bypass it with `--no-verify`.
- `main` takes squash merges only; the PR title becomes the commit on `main`.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
