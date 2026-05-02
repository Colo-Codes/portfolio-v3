// Build-time content pipeline.
// Copies co-located images to public/content/<type>/<slug>/, mirrors raw .md
// for LLM crawlers at /<type>/<slug>.md, and emits /llms.txt.
// Idempotent: clears its own outputs each run. Touches only public/content/,
// public/{blog,projects,testimonials}/*.md, and public/llms.txt.

import fs from 'node:fs/promises';
import path from 'node:path';
import matter from 'gray-matter';

const ROOT = process.cwd();
const TYPES = ['blog', 'projects'];

async function rmrf(p) {
  await fs.rm(p, { recursive: true, force: true });
}
async function ensure(p) {
  await fs.mkdir(p, { recursive: true });
}

async function clearMdFiles(dir) {
  await ensure(dir);
  for (const f of await fs.readdir(dir)) {
    if (f.endsWith('.md')) await fs.unlink(path.join(dir, f));
  }
}

async function clearTestimonialMirrorFiles(dir) {
  await ensure(dir);
  for (const f of await fs.readdir(dir)) {
    if (f.endsWith('.md') || f.endsWith('.png')) {
      await fs.unlink(path.join(dir, f));
    }
  }
}

function rewriteImageLinks(md, absBase) {
  return md.replace(
    /!\[([^\]]*)\]\((?!https?:\/\/|\/|data:)(?:\.\/)?([^)]+)\)/g,
    (_, alt, file) => `![${alt}](${absBase}/${file})`,
  );
}

async function processType(type) {
  const srcDir = path.join(ROOT, 'content', type);
  const pubAssets = path.join(ROOT, 'public', 'content', type);
  const pubRaw = path.join(ROOT, 'public', type);

  await rmrf(pubAssets);
  await ensure(pubAssets);
  await clearMdFiles(pubRaw);

  const slugs = (await fs.readdir(srcDir, { withFileTypes: true }))
    .filter(d => d.isDirectory())
    .map(d => d.name);

  const index = [];
  for (const slug of slugs) {
    const slugSrc = path.join(srcDir, slug);
    const slugDst = path.join(pubAssets, slug);
    await ensure(slugDst);

    for (const f of await fs.readdir(slugSrc)) {
      if (f === 'index.md') continue;
      await fs.copyFile(path.join(slugSrc, f), path.join(slugDst, f));
    }

    const raw = await fs.readFile(path.join(slugSrc, 'index.md'), 'utf-8');
    const absBase = `/content/${type}/${slug}`;
    const rewritten = rewriteImageLinks(raw, absBase);
    await fs.writeFile(path.join(slugDst, 'index.md'), rewritten);
    await fs.writeFile(path.join(pubRaw, `${slug}.md`), rewritten);

    const { data } = matter(raw);
    index.push({
      type,
      slug,
      title: data.title ?? slug,
      description: data.excerpt ?? data.description ?? '',
      url: `/${type}/${slug}.md`,
    });
  }
  return index;
}

async function processTestimonials() {
  const srcDir = path.join(ROOT, 'content', 'testimonials');
  const pubRaw = path.join(ROOT, 'public', 'testimonials');
  await clearTestimonialMirrorFiles(pubRaw);

  const index = [];
  for (const f of await fs.readdir(srcDir)) {
    if (!f.endsWith('.md')) continue;
    const id = path.basename(f, '.md');
    const imageFile = `${id}.png`;
    const imageSrcPath = path.join(srcDir, imageFile);
    const imageDstPath = path.join(pubRaw, imageFile);

    const raw = await fs.readFile(path.join(srcDir, f), 'utf-8');
    await fs.writeFile(path.join(pubRaw, f), raw);
    try {
      await fs.access(imageSrcPath);
      await fs.copyFile(imageSrcPath, imageDstPath);
    } catch {
      // Testimonial images are optional during authoring.
    }
    const { data } = matter(raw);
    index.push({
      type: 'testimonials',
      slug: data.id ?? id,
      title: `Testimonial: ${data.name}`,
      description: data.headline ?? '',
      url: `/testimonials/${f}`,
    });
  }
  return index;
}

async function writeLlmsTxt(entries) {
  const lines = [
    '# Damian Demasi',
    '',
    '> Frontend engineer and AI systems builder based in Adelaide, Australia.',
    '> Specialises in React, Next.js, and AI-enabled developer workflows.',
    '> Currently working at Aligent as a Software Engineer.',
    '',
    "This site is Damian's personal portfolio. It contains a blog, case-study project write-ups,",
    'and client testimonials. Every page is also available as plain Markdown at the same path',
    'with a `.md` extension (e.g. `/blog/<slug>.md`, `/projects/<slug>.md`).',
    '',
    '## Contact',
    '',
    '- Email: work@damiandemasi.com',
    '- LinkedIn: https://www.linkedin.com/in/damian-demasi/',
    '- GitHub: https://github.com/colo-codes',
    '',
    '## Pages',
    '',
    '- [Home](/): Portfolio landing page with hero, featured projects, and latest posts',
    '- [Blog](/blog): All blog posts — React, Next.js, AI tooling, and developer workflows',
    '- [Projects](/projects): Case studies of selected software projects',
    '',
  ];

  const sectionLabels = {
    blog: 'Blog Posts',
    projects: 'Projects',
    testimonials: 'Testimonials',
  };
  for (const t of ['blog', 'projects', 'testimonials']) {
    const section = entries.filter(x => x.type === t);
    if (!section.length) continue;
    lines.push(`## ${sectionLabels[t]}`, '');
    for (const e of section) {
      lines.push(`- [${e.title}](${e.url}): ${e.description}`);
    }
    lines.push('');
  }

  await fs.writeFile(path.join(ROOT, 'public', 'llms.txt'), lines.join('\n'));
}

const all = [];
for (const type of TYPES) all.push(...(await processType(type)));
all.push(...(await processTestimonials()));
await writeLlmsTxt(all);
console.log(`Built content: ${all.length} entries`);
