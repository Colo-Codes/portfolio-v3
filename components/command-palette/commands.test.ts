import { describe, expect, it } from 'vitest';
import { buildCommands, filterCommand, getSearchKeywords } from './commands';

const commands = buildCommands({
  projects: [{ slug: 'present-fast', title: 'Building PRESENT.fast' }],
  posts: [{ slug: 'claude-code-hooks', title: 'Automating with hooks' }],
});

/**
 * Returns the command with the given id. Throws when no command has that id,
 * so a renamed id fails the test with a clear message.
 */
const findCommand = (id: string) => {
  const command = commands.find(item => item.id === id);
  if (!command) throw new Error(`Missing command ${id}`);
  return command;
};

/**
 * Returns the `filterCommand` score for one command, using the same arguments
 * that the cmdk library passes.
 */
const score = (id: string, search: string) => {
  const command = findCommand(id);
  return filterCommand(command.id, search, getSearchKeywords(command));
};

describe('buildCommands', () => {
  it('gives every command a unique id', () => {
    const ids = commands.map(command => command.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('links case studies and blog posts to their detail pages', () => {
    expect(findCommand('case-study-present-fast').action).toEqual({
      type: 'navigate',
      href: '/projects/present-fast',
    });
    expect(findCommand('post-claude-code-hooks').action).toEqual({
      type: 'navigate',
      href: '/blog/claude-code-hooks',
    });
  });

  it('opens contact email and social profiles as external links', () => {
    expect(findCommand('contact-email').action.type).toBe('external');
    expect(findCommand('social-github').action).toEqual({
      type: 'external',
      href: 'https://github.com/colo-codes',
    });
  });
});

describe('filterCommand', () => {
  it('shows every command when the search is empty or only spaces', () => {
    expect(score('nav-blog', '')).toBe(1);
    expect(score('nav-blog', '   ')).toBe(1);
  });

  it('ignores letter case and accents', () => {
    expect(score('nav-about', 'ABOUT')).toBe(2);
    expect(score('nav-about', 'abóut')).toBe(2);
  });

  it('requires every search term to appear somewhere in the command', () => {
    expect(score('case-study-present-fast', 'present fast')).toBeGreaterThan(0);
    expect(score('case-study-present-fast', 'present slow')).toBe(0);
  });

  it('matches keywords and slugs that are not in the label', () => {
    expect(score('nav-blog', 'articles')).toBe(1);
    expect(score('post-claude-code-hooks', 'claude-code')).toBe(1);
  });

  it('ranks a label that starts with the search above other matches', () => {
    expect(score('nav-projects', 'proj')).toBe(2);
    expect(score('case-study-present-fast', 'proj')).toBe(1);
  });
});
