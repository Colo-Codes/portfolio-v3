import type { ComponentType } from 'react';
import {
  AtSign,
  FileText,
  FolderOpen,
  House,
  Mail,
  Newspaper,
  Send,
  UserRound,
} from 'lucide-react';
import { GithubIcon, LinkedinIcon } from '@/components/shared/brand-icons';
import { CONTACT_EMAIL, SOCIAL_LINKS } from '@/lib/constants';

export type CommandAction =
  | { type: 'navigate'; href: string }
  | { type: 'external'; href: string };

export const COMMAND_GROUPS = [
  { id: 'navigation', heading: 'Go to' },
  { id: 'case-studies', heading: 'Case studies' },
  { id: 'posts', heading: 'Blog posts' },
  { id: 'contact', heading: 'Contact' },
  { id: 'social', heading: 'Social' },
] as const;

export type CommandGroupId = (typeof COMMAND_GROUPS)[number]['id'];

export interface PaletteCommand {
  id: string;
  label: string;
  group: CommandGroupId;
  icon: ComponentType<{ className?: string }>;
  action: CommandAction;
  keywords?: string[];
}

export interface CommandSource {
  slug: string;
  title: string;
}

const socialIcons: Record<string, PaletteCommand['icon']> = {
  LinkedIn: LinkedinIcon,
  GitHub: GithubIcon,
};

/**
 * Returns every palette command in display order. The case study and blog
 * post commands come from `projects` and `posts`. The social commands come
 * from `SOCIAL_LINKS`.
 */
export function buildCommands({
  projects,
  posts,
}: {
  projects: CommandSource[];
  posts: CommandSource[];
}): PaletteCommand[] {
  return [
    {
      id: 'nav-home',
      label: 'Home',
      group: 'navigation',
      icon: House,
      action: { type: 'navigate', href: '/' },
      keywords: ['start', 'landing'],
    },
    {
      id: 'nav-blog',
      label: 'Blog',
      group: 'navigation',
      icon: Newspaper,
      action: { type: 'navigate', href: '/blog' },
      keywords: ['posts', 'articles', 'writing'],
    },
    {
      id: 'nav-projects',
      label: 'Projects',
      group: 'navigation',
      icon: FolderOpen,
      action: { type: 'navigate', href: '/projects' },
      keywords: ['work', 'portfolio', 'case studies'],
    },
    {
      id: 'nav-about',
      label: 'About',
      group: 'navigation',
      icon: UserRound,
      action: { type: 'navigate', href: '/#about' },
      keywords: ['bio', 'experience'],
    },
    ...projects.map(
      (project): PaletteCommand => ({
        id: `case-study-${project.slug}`,
        label: project.title,
        group: 'case-studies',
        icon: FileText,
        action: { type: 'navigate', href: `/projects/${project.slug}` },
        keywords: ['project', 'case study', project.slug],
      }),
    ),
    ...posts.map(
      (post): PaletteCommand => ({
        id: `post-${post.slug}`,
        label: post.title,
        group: 'posts',
        icon: Newspaper,
        action: { type: 'navigate', href: `/blog/${post.slug}` },
        keywords: ['blog', 'article', post.slug],
      }),
    ),
    {
      id: 'contact-form',
      label: 'Send a message',
      group: 'contact',
      icon: Send,
      action: { type: 'navigate', href: '/#contact' },
      keywords: ['contact', 'form', 'hire'],
    },
    {
      id: 'contact-email',
      label: `Email ${CONTACT_EMAIL}`,
      group: 'contact',
      icon: Mail,
      action: { type: 'external', href: `mailto:${CONTACT_EMAIL}` },
      keywords: ['contact', 'mail'],
    },
    ...SOCIAL_LINKS.map(
      (link): PaletteCommand => ({
        id: `social-${link.label.toLowerCase()}`,
        label: link.label,
        group: 'social',
        icon: socialIcons[link.label] ?? AtSign,
        action: { type: 'external', href: link.href },
        keywords: ['social', 'profile', link.label === 'X' ? 'twitter' : ''],
      }),
    ),
  ];
}

/**
 * Returns the command label followed by the command keywords. The cmdk
 * library passes the filter only an item's value and keywords. Each item's
 * value is its id, so the label must be the first keyword.
 */
export const getSearchKeywords = (command: PaletteCommand) => [
  command.label,
  ...(command.keywords ?? []).filter(Boolean),
];

/** Lowercases text and removes accents, so a search for `about` matches `Abóut`. */
const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

/**
 * cmdk filter. Returns 0 to hide an item, 1 when every search term appears in
 * the label, keywords, or id, and 2 when the label also starts with the search.
 */
export function filterCommand(
  value: string,
  search: string,
  keywords: string[] = [],
): number {
  const query = normalize(search).trim();
  if (!query) return 1;

  const [label = '', ...otherKeywords] = keywords.map(normalize);
  const searchableText = [label, ...otherKeywords, normalize(value)].join(' ');
  const terms = query.split(/\s+/);

  if (!terms.every(term => searchableText.includes(term))) return 0;
  return label.startsWith(query) ? 2 : 1;
}
