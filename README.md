# Damian Demasi Portfolio

A personal portfolio and writing site built with Next.js 16, React 19, Tailwind CSS 4, shadcn/ui primitives, and Markdown content. The site presents Damian Demasi's frontend engineering work, AI systems projects, blog posts, testimonials, and contact information.

## What This Project Includes

- A single-page home route with hero, selected work, latest posts, about, testimonials, and contact sections.
- A paginated and filterable blog at `/blog`, with individual post pages at `/blog/[slug]`.
- A filterable projects index at `/projects`, with case study pages at `/projects/[slug]`.
- Markdown and frontmatter content stored in `content/`.
- A content build script that mirrors Markdown and images into `public/` for static access and LLM crawlers.
- Dark-mode-first theming with `next-themes`.
- A site-wide command palette (`⌘K` / `Ctrl K`) for jumping to pages, case studies, posts, and contact links. See [docs/command-palette.md](docs/command-palette.md).
- Framer Motion animations and reusable shared UI components.

## Tech Stack

- Next.js 16 App Router
- React 19
- TypeScript
- Tailwind CSS 4
- shadcn/ui and Radix primitives
- Framer Motion
- `react-markdown`, `remark-gfm`, and `rehype-slug`
- Umami analytics

## Getting Started

Install dependencies:

```bash
pnpm install
```

Start the development server:

```bash
pnpm dev
```

Build for production:

```bash
pnpm build
```

Start the production server:

```bash
pnpm start
```

Run the linter:

```bash
pnpm lint
```

Run the tests (Vitest, jsdom, and Testing Library):

```bash
pnpm test        # single run
pnpm test:watch  # watch mode
```

## Content Structure

Content lives in `content/` and is read on the server through helpers in `lib/data/`.

- Blog posts live at `content/blog/<slug>/index.md`.
- Project case studies live at `content/projects/<slug>/index.md`.
- Testimonials live at `content/testimonials/<id>.md`.
- Co-located images, such as `cover.png` or inline Markdown images, live beside their Markdown file.

Inline images should use relative Markdown paths:

```md
![Screenshot](./screenshot.png)
```

The content build script copies these assets to `public/content/<type>/<slug>/` and rewrites mirrored Markdown files with absolute image URLs. If content or inline images are changed while the dev server is already running, run:

```bash
pnpm build:content
```

## Project Structure

- `app/` contains App Router pages, layout metadata, and global CSS imports.
- `components/home/` contains sections used on the home page.
- `components/blog/` contains blog listing and post detail UI.
- `components/projects/` contains project listing and case study UI.
- `components/layout/` contains site-wide navigation, footer, and theme controls.
- `components/command-palette/` contains the command palette, its command definitions, and tests.
- `components/shared/` contains reusable UI, markdown rendering, CTAs, badges, and animation helpers.
- `components/ui/` contains generated shadcn/ui primitives.
- `lib/data/` contains server-only content loading helpers.
- `lib/site.ts` holds the nav items, email address, and social links shared across the site.
- `scripts/build-content.mjs` mirrors content assets and generates `public/llms.txt`.

## Umami Tracking

Umami is loaded in `app/layout.tsx` when `NEXT_PUBLIC_UMAMI_ID` is available. The shared tracking helpers live in `lib/analytics.ts`:

- `umamiTrackProps(eventName, data)` adds `data-umami-event` attributes for click tracking.
- `trackEvent(eventName, data)` calls `window.umami?.track()` for manual events.

### Environment Variable

Set the Umami website ID with:

```bash
NEXT_PUBLIC_UMAMI_ID=your-umami-website-id
```

If the same ID is used in development, previews, and production, traffic from all environments will be recorded in the same Umami property. Use environment-specific IDs or add an environment guard if analytics should only run in production.

### Custom Events

The site currently tracks these custom events:

- `hero-contact-click`: hero "Get in touch" CTA.
- `hero-projects-click`: hero projects CTA.
- `hero-blog-click`: hero blog CTA.
- `post-click`: blog post cards and latest post links. Includes properties such as `slug`, `featured`, and `location`.
- `project-click`: project detail links, project cards, and latest project links. Includes `slug` and `location`.
- `project-live-click`: live project links. Includes `slug` and `location`.
- `project-repo-click`: repository links. Includes `slug` and `location`.
- `project-github-click`: GitHub/source links. Includes `slug` and `location`.
- `contact-email-click`: email links in the hero, contact section, and footer. Includes `location`.
- `social-click`: social profile links. Includes `network` and `location`.
- `outbound-link`: external links in Markdown articles and selected inline content. Includes `url` and `location`.
- `contact-form-submit`: contact form submissions. Includes `result`, either `success` or `error`.

Commands run from the command palette reuse `project-click`, `post-click`, `contact-email-click`, and `social-click` with `location: 'command-palette'`.

Umami also records pageviews automatically once the script is loaded.

## Notes

- Data loading helpers are server-only and should not be imported directly into Client Components.
- Project Markdown uses root-level `##` headings as case study steps.
- `next.config.mjs` intentionally ignores TypeScript build errors and disables Next image optimization.
