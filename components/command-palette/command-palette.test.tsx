import type { ReactNode } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CommandPaletteProvider } from './command-palette';
import { CommandPaletteTrigger } from './command-palette-trigger';

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  setTheme: vi.fn(),
  pathname: '/blog',
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mocks.push }),
  usePathname: () => mocks.pathname,
}));

vi.mock('next-themes', () => ({
  useTheme: () => ({ resolvedTheme: 'dark', setTheme: mocks.setTheme }),
}));

const projects = [{ slug: 'agent-harness', title: 'Agent harness' }];
const posts = [{ slug: 'claude-code-hooks', title: 'Claude Code hooks' }];

/** Renders the provider with an outside button, the trigger and optional extra children. */
function renderPalette(children?: ReactNode) {
  const user = userEvent.setup();
  render(
    <CommandPaletteProvider projects={projects} posts={posts}>
      <button type='button'>Outside</button>
      <CommandPaletteTrigger />
      {children}
    </CommandPaletteProvider>,
  );
  return user;
}

/** Presses Ctrl+K. */
const openWithShortcut = (user: UserEvent) =>
  user.keyboard('{Control>}k{/Control}');

/** Returns the palette dialog, or null when it's closed. */
const queryDialog = () => screen.queryByRole('dialog', { name: 'Command palette' });
/** Returns the search input. */
const getInput = () => screen.getByRole('combobox', { name: 'Search commands' });
/** Returns the option cmdk has highlighted. */
const getSelectedOption = () =>
  screen
    .getAllByRole('option')
    .find(option => option.getAttribute('aria-selected') === 'true');

beforeEach(() => {
  vi.clearAllMocks();
  mocks.pathname = '/blog';
});

describe('keyboard behaviour', () => {
  it('opens with Ctrl+K and focuses the search input', async () => {
    const user = renderPalette();
    expect(queryDialog()).not.toBeInTheDocument();

    await openWithShortcut(user);

    expect(queryDialog()).toBeInTheDocument();
    expect(getInput()).toHaveFocus();
  });

  it('toggles with Cmd+K', async () => {
    const user = renderPalette();

    await user.keyboard('{Meta>}k{/Meta}');
    expect(queryDialog()).toBeInTheDocument();

    await user.keyboard('{Meta>}k{/Meta}');
    expect(queryDialog()).not.toBeInTheDocument();
  });

  it('ignores K without a modifier or with Shift or Alt', async () => {
    const user = renderPalette();

    await user.keyboard('k');
    await user.keyboard('{Control>}{Shift>}k{/Shift}{/Control}');
    await user.keyboard('{Meta>}{Alt>}k{/Alt}{/Meta}');

    expect(queryDialog()).not.toBeInTheDocument();
  });

  it('closes with Escape', async () => {
    const user = renderPalette();
    await openWithShortcut(user);

    await user.keyboard('{Escape}');

    expect(queryDialog()).not.toBeInTheDocument();
  });

  it('highlights the first command and moves the highlight with the arrow keys', async () => {
    const user = renderPalette();
    await openWithShortcut(user);

    expect(getSelectedOption()).toHaveTextContent('Home');

    await user.keyboard('{ArrowDown}');
    expect(getSelectedOption()).toHaveTextContent('Blog');

    await user.keyboard('{ArrowUp}');
    expect(getSelectedOption()).toHaveTextContent('Home');
  });

  it('wraps around at either end of the list', async () => {
    const user = renderPalette();
    await openWithShortcut(user);

    await user.keyboard('{ArrowUp}');
    expect(getSelectedOption()).toHaveTextContent('Switch to light theme');

    await user.keyboard('{ArrowDown}');
    expect(getSelectedOption()).toHaveTextContent('Home');
  });

  it('points aria-activedescendant at the highlighted option', async () => {
    const user = renderPalette();
    await openWithShortcut(user);
    await user.keyboard('{ArrowDown}');

    expect(getInput()).toHaveAttribute(
      'aria-activedescendant',
      getSelectedOption()?.id,
    );
  });

  it('runs the highlighted command with Enter and closes', async () => {
    const user = renderPalette();
    await openWithShortcut(user);

    await user.keyboard('{ArrowDown}{Enter}');

    expect(mocks.push).toHaveBeenCalledWith('/blog');
    expect(queryDialog()).not.toBeInTheDocument();
  });

  it('opens social links in a new tab', async () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    const user = renderPalette();
    await openWithShortcut(user);

    await user.type(getInput(), 'github');
    await user.keyboard('{Enter}');

    expect(open).toHaveBeenCalledWith(
      'https://github.com/colo-codes',
      '_blank',
      'noopener,noreferrer',
    );
    open.mockRestore();
  });

  it('switches to the opposite theme', async () => {
    const user = renderPalette();
    await openWithShortcut(user);

    await user.type(getInput(), 'light theme');
    await user.keyboard('{Enter}');

    expect(mocks.setTheme).toHaveBeenCalledWith('light');
  });
});

describe('filtering', () => {
  it('filters commands by label', async () => {
    const user = renderPalette();
    await openWithShortcut(user);

    await user.type(getInput(), 'agent harness');

    expect(screen.getByRole('option', { name: 'Agent harness' })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'Home' })).not.toBeInTheDocument();
    expect(getSelectedOption()).toHaveTextContent('Agent harness');
  });

  it('matches hidden keywords', async () => {
    const user = renderPalette();
    await openWithShortcut(user);

    await user.type(getInput(), 'twitter');

    expect(getSelectedOption()).toHaveTextContent('X');
  });

  it('matches hint text', async () => {
    const user = renderPalette();
    await openWithShortcut(user);

    await user.type(getInput(), 'colo-codes');

    expect(getSelectedOption()).toHaveTextContent('GitHub');
  });

  it('hides groups without matches', async () => {
    const user = renderPalette();
    await openWithShortcut(user);
    expect(screen.getByRole('group', { name: 'Navigation' })).toBeInTheDocument();

    await user.type(getInput(), 'agent harness');

    expect(screen.queryByRole('group', { name: 'Navigation' })).not.toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Case studies' })).toBeInTheDocument();
  });

  it('shows an empty state and announces the result count', async () => {
    const user = renderPalette();
    await openWithShortcut(user);

    await user.type(getInput(), 'github');
    expect(screen.getByRole('status')).toHaveTextContent('1 result');

    await user.clear(getInput());
    await user.type(getInput(), 'zzzzzz');
    expect(screen.getByText('No results found.')).toBeInTheDocument();
    expect(screen.queryAllByRole('option')).toHaveLength(0);
    expect(screen.getByRole('status')).toHaveTextContent('0 results');
  });

  it('starts with an empty search when reopened', async () => {
    const user = renderPalette();
    await openWithShortcut(user);
    await user.type(getInput(), 'github');
    await user.keyboard('{Escape}');

    await openWithShortcut(user);

    expect(getInput()).toHaveValue('');
    expect(getSelectedOption()).toHaveTextContent('Home');
  });
});

describe('focus management', () => {
  it('restores focus to the previously focused element when closed', async () => {
    const user = renderPalette();
    const outside = screen.getByRole('button', { name: 'Outside' });
    outside.focus();

    await openWithShortcut(user);
    expect(getInput()).toHaveFocus();

    await user.keyboard('{Escape}');
    // Focus is restored in Radix's close-autofocus callback, on the next tick
    // after the dialog unmounts.
    await waitFor(() => expect(outside).toHaveFocus());
  });

  it('restores focus to the trigger button after opening it with a click', async () => {
    const user = renderPalette();
    const trigger = screen.getByRole('button', { name: 'Search site' });

    await user.click(trigger);
    expect(getInput()).toHaveFocus();
    expect(trigger).toHaveAttribute('aria-expanded', 'true');

    await user.keyboard('{Escape}');
    await waitFor(() => expect(trigger).toHaveFocus());
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('keeps Tab and Shift+Tab inside the dialog', async () => {
    const user = renderPalette();
    await openWithShortcut(user);
    const close = screen.getByRole('button', { name: 'Close' });

    await user.tab();
    expect(close).toHaveFocus();

    await user.tab();
    expect(getInput()).toHaveFocus();

    await user.tab({ shift: true });
    expect(close).toHaveFocus();
  });

  it('hides the rest of the page from assistive technology while open', async () => {
    const user = renderPalette();
    const outside = screen.getByRole('button', { name: 'Outside' });

    await openWithShortcut(user);
    expect(outside.closest('[aria-hidden="true"]')).not.toBeNull();

    await user.keyboard('{Escape}');
    expect(outside.closest('[aria-hidden="true"]')).toBeNull();
  });

  it('moves focus to the target section for in-page links on the home page', async () => {
    mocks.pathname = '/';
    const scrollIntoView = vi.spyOn(Element.prototype, 'scrollIntoView');
    const user = renderPalette(<section id='about'>About section</section>);
    await openWithShortcut(user);

    await user.type(getInput(), 'about');
    await user.keyboard('{Enter}');

    const section = screen.getByText('About section');
    await waitFor(() => expect(section).toHaveFocus());
    expect(scrollIntoView).toHaveBeenCalled();
    expect(mocks.push).not.toHaveBeenCalled();
    scrollIntoView.mockRestore();
  });

  it('routes to home sections from other pages', async () => {
    const user = renderPalette();
    await openWithShortcut(user);

    await user.type(getInput(), 'about');
    await user.keyboard('{Enter}');

    expect(mocks.push).toHaveBeenCalledWith('/#about');
  });
});

describe('screen reader semantics', () => {
  it('exposes the input as a combobox that controls a listbox of options', async () => {
    const user = renderPalette();
    await openWithShortcut(user);

    const input = getInput();
    const listbox = screen.getByRole('listbox');
    expect(input).toHaveAttribute('aria-expanded', 'true');
    expect(input).toHaveAttribute('aria-controls', listbox.id);
    expect(screen.getAllByRole('option').length).toBeGreaterThan(0);
  });

  it('labels the dialog and describes how to use it', async () => {
    const user = renderPalette();
    await openWithShortcut(user);

    expect(queryDialog()).toHaveAccessibleDescription(/arrow keys/);
  });

  it('announces links that open in a new tab', async () => {
    const user = renderPalette();
    await openWithShortcut(user);

    expect(
      screen.getByRole('option', { name: /GitHub.*opens in a new tab/ }),
    ).toBeInTheDocument();
  });

  it('advertises the shortcut on the trigger', () => {
    renderPalette();

    expect(screen.getByRole('button', { name: 'Search site' })).toHaveAttribute(
      'aria-keyshortcuts',
      'Meta+K Control+K',
    );
  });
});
