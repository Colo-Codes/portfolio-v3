import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';

export interface Post {
  slug: string;
  title: string;
  excerpt: string;
  body: string;
  coverImage: string;
  date: string;
  categories: string[];
  featured?: boolean;
  keyTakeaways?: string[];
}

const contentDir = path.join(process.cwd(), 'content/blog');

function readPost(slug: string): Post | undefined {
  const file = path.join(contentDir, slug, 'index.md');
  if (!fs.existsSync(file)) return undefined;
  const { data, content } = matter(fs.readFileSync(file, 'utf-8'));
  const categoriesFromFrontmatter = Array.isArray(data.categories)
    ? data.categories
    : [];
  const categoriesFromLegacyFields = [data.category, ...(data.tags ?? [])];
  const categories = [
    ...new Set(
      [...categoriesFromFrontmatter, ...categoriesFromLegacyFields]
        .map(value => (typeof value === 'string' ? value.trim() : ''))
        .filter(Boolean),
    ),
  ];

  return {
    slug,
    title: data.title,
    excerpt: data.excerpt,
    body: content,
    coverImage: `/content/blog/${slug}/${data.coverImage}`,
    date: data.date,
    categories,
    featured: data.featured,
    keyTakeaways: data.keyTakeaways,
  };
}

export function getPostBySlug(slug: string): Post | undefined {
  return readPost(slug);
}

export function getAllPosts(): Post[] {
  return fs
    .readdirSync(contentDir, { withFileTypes: true })
    .filter(d => d.isDirectory())
    .map(d => readPost(d.name))
    .filter((p): p is Post => p !== undefined)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
}

export function getFeaturedPosts(): Post[] {
  return getAllPosts().filter(post => post.featured);
}

export function getPostsByCategory(category: string): Post[] {
  return getAllPosts().filter(post => post.categories.includes(category));
}
