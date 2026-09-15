import type { ComponentType } from 'react';
import { defaultFilter } from 'cmdk';
import {
  BookOpen,
  Briefcase,
  FileText,
  House,
  Mail,
  MessageSquare,
  Moon,
  Sun,
  User,
} from 'lucide-react';
import {
  GithubIcon,
  LinkedinIcon,
  XIcon,
} from '@/components/shared/brand-icons';
import type { UmamiEventData } from '@/lib/analytics';
import {
  contactEmail,
  contactHref,
  navItems,
  socialLinks,
  type SocialNetwork,
} from '@/lib/site';

export type CommandIcon = ComponentType<{ className?: string }>;

export type CommandAction =
  // Internal route (`/blog`) or home page section (`/#about`).
  | { type: 'navigate'; href: string }
  // `https:` opens in a new tab, `mailto:` hands off to the mail client.
  | { type: 'external'; href: string }
  | { type: 'set-theme'; theme: 'light' | 'dark' };

export type CommandGroupId =
  | 'navigation'
  | 'case-studies'
  | 'posts'
  | 'contact'
  | 'preferences';

export interface PaletteCommand {
  // Unique and stable. Used as the cmdk item value.
  id: string;
  label: string;
  // Secondary text shown on the right of the item. Searchable.
  hint?: string;
  group: CommandGroupId;
  icon: CommandIcon;
  action: CommandAction;
  // Extra search terms that aren't visible.
  keywords?: string[];
  track?: { event: string; data?: UmamiEventData };
}

export interface CommandEntry {
  slug: string;
  title: string;
}

// Display order of the groups in the palette.
export const commandGroups: { id: CommandGroupId; heading: string }[] = [
  { id: 'navigation', heading: 'Navigation' },
  { id: 'case-studies', heading: 'Case studies' },
  { id: 'posts', heading: 'Blog posts' },
  { id: 'contact', heading: 'Contact & social' },
  { id: 'preferences', heading: 'Preferences' },
];

const TRACK_LOCATION = 'command-palette';

const navDetails: Record<string, { icon: CommandIcon; keywords: string[] }> = {
  '/': { icon: House, keywords: ['start', 'landing'] },
  '/blog': { icon: BookOpen, keywords: ['posts', 'articles', 'writing'] },
  '/projects': { icon: Briefcase, keywords: ['work', 'portfolio', 'case studies'] },
  '/#about': { icon: User, keywords: ['bio', 'experience'] },
};

const socialDetails: Record<SocialNetwork, { icon: CommandIcon; keywords: string[] }> = {
  linkedin: { icon: LinkedinIcon, keywords: ['social', 'profile', 'cv'] },
  github: { icon: GithubIcon, keywords: ['social', 'code', 'repositories'] },
  x: { icon: XIcon, keywords: ['social', 'twitter'] },
};

interface BuildCommandsOptions {
  projects: CommandEntry[];
  posts: CommandEntry[];
  // next-themes `resolvedTheme`. Undefined before hydration.
  theme?: string;
}

/**
 * Builds every palette command: navigation, case studies, blog posts,
 * contact and social links, and the theme toggle.
 */
export function buildCommands({
  projects,
  posts,
  theme,
}: BuildCommandsOptions): PaletteCommand[] {
  // The site defaults to dark, so treat an unresolved theme as dark.
  const isDark = theme !== 'light';

  return [
    ...navItems.map(
      (item): PaletteCommand => ({
        id: `nav:${item.href}`,
        label: item.label,
        group: 'navigation',
        icon: navDetails[item.href]?.icon ?? FileText,
        keywords: navDetails[item.href]?.keywords,
        action: { type: 'navigate', href: item.href },
      }),
    ),
    ...projects.map(
      (project): PaletteCommand => ({
        id: `project:${project.slug}`,
        label: project.title,
        group: 'case-studies',
        icon: Briefcase,
        keywords: ['project', 'case study'],
        action: { type: 'navigate', href: `/projects/${project.slug}` },
        track: {
          event: 'project-click',
          data: { slug: project.slug, location: TRACK_LOCATION },
        },
      }),
    ),
    ...posts.map(
      (post): PaletteCommand => ({
        id: `post:${post.slug}`,
        label: post.title,
        group: 'posts',
        icon: FileText,
        keywords: ['blog', 'post', 'article'],
        action: { type: 'navigate', href: `/blog/${post.slug}` },
        track: {
          event: 'post-click',
          data: { slug: post.slug, location: TRACK_LOCATION },
        },
      }),
    ),
    {
      id: 'contact:form',
      label: 'Contact form',
      group: 'contact',
      icon: MessageSquare,
      keywords: ['get in touch', 'message', 'hire'],
      action: { type: 'navigate', href: contactHref },
    },
    {
      id: 'contact:email',
      label: 'Send an email',
      hint: contactEmail,
      group: 'contact',
      icon: Mail,
      keywords: ['contact', 'mail'],
      action: { type: 'external', href: `mailto:${contactEmail}` },
      track: {
        event: 'contact-email-click',
        data: { location: TRACK_LOCATION },
      },
    },
    ...(Object.keys(socialLinks) as SocialNetwork[]).map(
      (network): PaletteCommand => ({
        id: `social:${network}`,
        label: socialLinks[network].label,
        hint: socialLinks[network].display,
        group: 'contact',
        icon: socialDetails[network].icon,
        keywords: socialDetails[network].keywords,
        action: { type: 'external', href: socialLinks[network].href },
        track: {
          event: 'social-click',
          data: { network, location: TRACK_LOCATION },
        },
      }),
    ),
    {
      id: 'preferences:theme',
      label: isDark ? 'Switch to light theme' : 'Switch to dark theme',
      group: 'preferences',
      icon: isDark ? Sun : Moon,
      keywords: ['theme', 'appearance', 'mode', 'dark', 'light'],
      action: { type: 'set-theme', theme: isDark ? 'light' : 'dark' },
    },
  ];
}

/**
 * Scores a command against the search query with cmdk's fuzzy matcher,
 * using its label, keywords and hint. 0 hides the command; higher scores
 * sort first.
 */
export function filterCommand(command: PaletteCommand, search: string): number {
  const terms = [...(command.keywords ?? [])];
  if (command.hint) terms.push(command.hint);
  return defaultFilter(command.label, search, terms);
}

/** Whether an action opens a new browser tab (external web links, but not `mailto:`). */
export function opensInNewTab(action: CommandAction): boolean {
  return action.type === 'external' && !action.href.startsWith('mailto:');
}
