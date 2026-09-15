# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
pnpm dev        # Start dev server (Next.js with Turbopack)
pnpm build      # Production build
pnpm lint       # ESLint
pnpm test       # Vitest component and unit tests (*.test.ts, *.test.tsx)
pnpm start      # Start production server
```

Add shadcn components:

```bash
pnpx shadcn@latest add <component>
```

## Architecture

Next.js 16 App Router portfolio site. No backend.

**Routes:**

- `/` — single-page with stacked home sections
- `/blog` — paginated, filterable post list; `/blog/[slug]` — post detail
- `/projects` — filterable project list; `/projects/[slug]` — case study detail

**Content** (`content/`): Markdown + frontmatter.

- `blog/<slug>/index.md` + `cover.<ext>` + co-located inline images. Folder name is the slug (no `slug` field in frontmatter).
- `projects/<slug>/index.md` + `cover.<ext>`. Each `## Heading` at the body root is one stepper step (don't put preamble before the first H2). Use `### ` for sub-sections inside a step. `lessonsLearned` is a frontmatter array.
- `testimonials/<id>.md` — frontmatter only, empty body.
- Inline images use `![alt](./file.png)` — the build script rewrites these to absolute `/content/<type>/<slug>/file.png` in the public mirror.
- After adding inline images or editing content while `pnpm dev` is running, rerun `pnpm build:content` so the public mirror picks up the new files. Page rendering re-reads `content/` on every request.

**Build pipeline** (`scripts/build-content.mjs`, wired to `predev`/`prebuild`):

- Copies co-located images to `public/content/<type>/<slug>/`.
- Mirrors raw `.md` to `public/<type>/<slug>.md` (with absolute image URLs) so LLM crawlers can fetch e.g. `/blog/<slug>.md`.
- Generates `public/llms.txt` listing all entries.

**Data layer** (`lib/data/`): `posts.ts`, `projects.ts`, `testimonials.ts` read from `content/` via `fs` + `gray-matter` (server-only). Posts/projects expose markdown body as `body` (string). Projects derive `steps[]` from H2-splitting the body. Data is fetched in Server Component pages and passed as props to Client Components — never import data functions directly in Client Components.

**Markdown rendering:** `components/shared/markdown.tsx` (`react-markdown` + `remark-gfm` + `rehype-slug`). Routes fenced code into `components/blog/code-block.tsx`. Used by both blog posts and project steps via a `variant` prop.

**Components structure:**

- `components/home/` — home page sections (Hero, FeaturedProjects, LatestPosts, etc.)
- `components/layout/` — Navbar, Footer, ThemeToggle
- `components/command-palette/`: the Cmd/Ctrl + K palette. It holds command definitions, the provider mounted in `app/layout.tsx`, and the navbar trigger. See `docs/command-palette.md`.
- `components/blog/` — BlogList, PostCard, PostContent, CodeBlock
- `components/projects/` — ProjectList, ProjectCard, ProjectContent
- `components/shared/` — reusable animation/utility components (ScrollReveal, AnimatedText, SectionHeading, TechBadge)
- `components/ui/` — shadcn/ui primitives (auto-generated, don't hand-edit)

**Styling:** Tailwind v4 with CSS variables in `styles/globals.css` (oklch color space). shadcn "new-york" style, neutral base color. Custom fonts: Geist Sans (`font-sans`), Geist Mono (`font-mono`), JetBrains Mono (`font-serif`).

**Animations:** Framer Motion throughout. `components/shared/scroll-reveal.tsx` wraps sections. Reading progress bar in `components/shared/reading-progress.tsx`.

**Theme:** `next-themes` with `defaultTheme="dark"`, class-based switching via `ThemeProvider`.

**`next.config.mjs`:** `typescript.ignoreBuildErrors: true` and `images.unoptimized: true` are set intentionally.

**Analytics:** `@vercel/analytics` loaded only in production.

## Development Guidelines

- Do not reimplement components that already exist. Before implementing anything, check if it already exists in the `components/` directory. If it doesn't, evaluate if it should be a new component, if it can be added to an existing component, or coded in-place.
- Do not assume anything when implementing features. Always ask the user for clarification if needed.
- Don't hardcode colours inline in Tailwind classes. Use the CSS variables defined in `app/globals.css` instead.
