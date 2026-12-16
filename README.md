# Tuhama Qlyshi — Portfolio

Personal site for Tuhama Qlyshi, a senior frontend engineer. Live at [tuhama.vercel.app](https://tuhama.vercel.app).

The site covers experience, skills, featured projects, education and languages, and contact, in English, Arabic, and German.

## Stack

- [Next.js](https://nextjs.org) App Router and React
- [next-intl](https://next-intl.dev) for English, Arabic, and German
- Tailwind CSS and [next-themes](https://github.com/pacocoursey/next-themes)
- Vitest and Testing Library
- Deployed on Vercel through GitHub Actions

## Getting started

Requires Node.js 24 and pnpm 10.

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000). Arabic is at `/ar` and German is at `/de`. English is served at `/`.

## Scripts

| Command | What it does |
| --- | --- |
| `pnpm dev` | Start the development server |
| `pnpm build` | Production build |
| `pnpm start` | Serve the production build |
| `pnpm lint` | Run ESLint |
| `pnpm test:unit` | Run unit tests once |
| `pnpm test:watch` | Run unit tests in watch mode |
| `pnpm test:coverage` | Run unit tests with coverage |
| `pnpm chat:check` | Ask a running chat about 20 test questions (calls the real model) |
| `pnpm arch:check` | Check import boundaries with dependency-cruiser |
| `pnpm arch:graph` | Render the import graph to `public/architecture/dependency-graph.svg` |

## Chatbot

"Ask about Tuhama" answers visitors' questions from the site copy, the CV and `src/content/projects.md`. It is off by default. To turn it on, set these in `.env.local` or in the Vercel project settings:

| Variable | Value |
| --- | --- |
| `CHAT_ENABLED` | `true` |
| `ANTHROPIC_API_KEY` | A key from the Claude Console, from a workspace with a spend limit |

Vercel reads these when it builds a deployment. After adding or changing `ANTHROPIC_API_KEY` (or `CHAT_ENABLED`) in the Vercel project settings, redeploy production by re-running the "Enterprise Quality Gate & Deploy" workflow in GitHub Actions. The running site keeps the old values until then.

After changing the prompt, the model or the content, start the site and run `pnpm chat:check`, then read the answers. Pass a URL to check a deployment.

Before turning it on in production, add a Vercel Firewall rule that limits `/api/chat` to 10 requests per minute for each IP address. The app itself has no limit per visitor.

Why the chat is built this way: [docs/adr](docs/adr/README.md).

## Site URL

Canonical links default to `https://tuhama.vercel.app`. Set `NEXT_PUBLIC_SITE_URL` to override that (for example in a preview). On Vercel production, `VERCEL_PROJECT_PRODUCTION_URL` is used when the public URL is unset.

![CodeRabbit Pull Request Reviews](https://img.shields.io/coderabbit/prs/github/Tuhama/portfolio?utm_source=oss&utm_medium=github&utm_campaign=Tuhama%2Fportfolio&labelColor=171717&color=FF570A&link=https%3A%2F%2Fcoderabbit.ai&label=CodeRabbit+Reviews)
