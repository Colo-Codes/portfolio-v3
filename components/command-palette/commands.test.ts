import { describe, expect, it } from 'vitest';
import { buildCommands, filterCommand, opensInNewTab } from './commands';
import { getShortcutLabel, isPaletteShortcut } from './shortcut';

const projects = [
  { slug: 'agent-harness', title: 'Agent harness' },
  { slug: 'present-fast', title: 'Present fast' },
];
const posts = [{ slug: 'claude-code-hooks', title: 'Claude Code hooks' }];

/** Counts commands per group id. */
const countByGroup = (commands: ReturnType<typeof buildCommands>) =>
  commands.reduce<Record<string, number>>((counts, command) => {
    counts[command.group] = (counts[command.group] ?? 0) + 1;
    return counts;
  }, {});

describe('buildCommands', () => {
  it('builds navigation, case study, post, contact and preference commands', () => {
    const commands = buildCommands({ projects, posts });

    expect(countByGroup(commands)).toEqual({
      navigation: 4,
      'case-studies': 2,
      posts: 1,
      contact: 5,
      preferences: 1,
    });
  });

  it('gives every command a unique id', () => {
    const ids = buildCommands({ projects, posts }).map(command => command.id);

    expect(new Set(ids).size).toBe(ids.length);
  });

  it('links case studies and posts to their detail pages', () => {
    const commands = buildCommands({ projects, posts });

    expect(commands.find(c => c.id === 'project:agent-harness')?.action).toEqual({
      type: 'navigate',
      href: '/projects/agent-harness',
    });
    expect(commands.find(c => c.id === 'post:claude-code-hooks')?.action).toEqual({
      type: 'navigate',
      href: '/blog/claude-code-hooks',
    });
  });

  it('offers the opposite of the resolved theme, defaulting to dark', () => {
    /** Returns the theme command built for the given resolved theme. */
    const themeCommand = (theme?: string) =>
      buildCommands({ projects, posts, theme }).find(
        c => c.id === 'preferences:theme',
      );

    expect(themeCommand('dark')?.action).toEqual({ type: 'set-theme', theme: 'light' });
    expect(themeCommand('light')?.label).toBe('Switch to dark theme');
    expect(themeCommand(undefined)?.label).toBe('Switch to light theme');
  });
});

describe('filterCommand', () => {
  const commands = buildCommands({ projects, posts });
  /** Returns the command with the given id. */
  const byId = (id: string) => commands.find(c => c.id === id)!;

  it('matches labels case-insensitively', () => {
    expect(filterCommand(byId('project:present-fast'), 'PRESENT')).toBeGreaterThan(0);
  });

  it('matches keywords and hints', () => {
    expect(filterCommand(byId('social:x'), 'twitter')).toBeGreaterThan(0);
    expect(filterCommand(byId('contact:email'), 'damiandemasi.com')).toBeGreaterThan(0);
  });

  it('rejects unrelated queries', () => {
    expect(filterCommand(byId('nav:/blog'), 'zzz')).toBe(0);
  });
});

describe('opensInNewTab', () => {
  it('is true for web links and false for mailto and internal links', () => {
    expect(opensInNewTab({ type: 'external', href: 'https://x.com' })).toBe(true);
    expect(opensInNewTab({ type: 'external', href: 'mailto:a@b.c' })).toBe(false);
    expect(opensInNewTab({ type: 'navigate', href: '/blog' })).toBe(false);
  });
});

describe('isPaletteShortcut', () => {
  /** Builds a K keydown event with no modifiers, plus overrides. */
  const event = (overrides: Partial<KeyboardEvent>) =>
    ({ key: 'k', metaKey: false, ctrlKey: false, altKey: false, shiftKey: false, ...overrides }) as KeyboardEvent;

  it('accepts Cmd+K and Ctrl+K, including with Caps Lock', () => {
    expect(isPaletteShortcut(event({ metaKey: true }))).toBe(true);
    expect(isPaletteShortcut(event({ ctrlKey: true }))).toBe(true);
    expect(isPaletteShortcut(event({ ctrlKey: true, key: 'K' }))).toBe(true);
  });

  it('rejects other combinations', () => {
    expect(isPaletteShortcut(event({}))).toBe(false);
    expect(isPaletteShortcut(event({ metaKey: true, shiftKey: true }))).toBe(false);
    expect(isPaletteShortcut(event({ ctrlKey: true, altKey: true }))).toBe(false);
    expect(isPaletteShortcut(event({ ctrlKey: true, key: 'j' }))).toBe(false);
  });
});

describe('getShortcutLabel', () => {
  it('shows ⌘K on Apple platforms and Ctrl K elsewhere', () => {
    expect(getShortcutLabel('Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0)')).toBe('⌘K');
    expect(getShortcutLabel('Mozilla/5.0 (Windows NT 10.0; Win64; x64)')).toBe('Ctrl K');
  });
});
