import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CommandPaletteProvider } from './command-palette';
import { CommandPaletteTrigger } from './command-palette-trigger';

const { push } = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push }),
  usePathname: () => '/blog',
}));

afterEach(() => {
  vi.restoreAllMocks();
  push.mockReset();
});

/**
 * Renders the provider with one case study, one blog post, a button outside
 * the palette, and the navbar trigger. Returns a user-event instance.
 */
function renderPalette() {
  const user = userEvent.setup();

  render(
    <CommandPaletteProvider
      projects={[{ slug: 'present-fast', title: 'Building PRESENT.fast' }]}
      posts={[{ slug: 'claude-code-hooks', title: 'Automating with hooks' }]}>
      <button type='button'>Outside button</button>
      <CommandPaletteTrigger />
    </CommandPaletteProvider>,
  );

  return { user };
}

/** Presses Cmd + K and waits until the search input has focus. */
async function openWithShortcut(user: ReturnType<typeof userEvent.setup>) {
  await user.keyboard('{Meta>}k{/Meta}');
  await waitFor(() => expect(getSearchInput()).toHaveFocus());
}

/** Returns the palette dialog. Throws when the palette is closed. */
const getDialog = () =>
  screen.getByRole('dialog', { name: 'Command palette' });

/** Returns the palette search input. Throws when the palette is closed. */
const getSearchInput = () => screen.getByRole('combobox');

/**
 * Returns the option that has `aria-selected="true"`. Returns undefined when
 * no option is highlighted.
 */
const getHighlightedOption = () =>
  screen
    .getAllByRole('option')
    .find(option => option.getAttribute('aria-selected') === 'true');

describe('keyboard behaviour', () => {
  it('opens with Cmd + K and focuses the search input', async () => {
    const { user } = renderPalette();

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await openWithShortcut(user);

    expect(getDialog()).toBeInTheDocument();
  });

  it('opens with Ctrl + K and closes when the shortcut is pressed again', async () => {
    const { user } = renderPalette();

    await user.keyboard('{Control>}k{/Control}');
    expect(getDialog()).toBeInTheDocument();

    await user.keyboard('{Control>}k{/Control}');
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
  });

  it('closes with Escape without running a command', async () => {
    const { user } = renderPalette();
    await openWithShortcut(user);

    await user.keyboard('{Escape}');

    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    expect(push).not.toHaveBeenCalled();
  });

  it('moves the highlight with the arrow keys and wraps at both ends', async () => {
    const { user } = renderPalette();
    await openWithShortcut(user);

    expect(getHighlightedOption()).toHaveTextContent('Home');

    await user.keyboard('{ArrowDown}');
    expect(getHighlightedOption()).toHaveTextContent('Blog');

    await user.keyboard('{ArrowUp}{ArrowUp}');
    expect(getHighlightedOption()).toHaveTextContent('X');

    await user.keyboard('{ArrowDown}');
    expect(getHighlightedOption()).toHaveTextContent('Home');
  });

  it('navigates to the highlighted command when Enter is pressed', async () => {
    const { user } = renderPalette();
    await openWithShortcut(user);

    await user.keyboard('{ArrowDown}{Enter}');

    await waitFor(() => expect(push).toHaveBeenCalledWith('/blog'));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('opens social links in a new tab', async () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    const { user } = renderPalette();
    await openWithShortcut(user);

    await user.type(getSearchInput(), 'github');
    await user.keyboard('{Enter}');

    expect(open).toHaveBeenCalledWith(
      'https://github.com/colo-codes',
      '_blank',
      'noopener,noreferrer',
    );
    expect(push).not.toHaveBeenCalled();
  });
});

describe('filtering', () => {
  it('shows only the commands that match the search', async () => {
    const { user } = renderPalette();
    await openWithShortcut(user);

    await user.type(getSearchInput(), 'present fast');

    const options = screen.getAllByRole('option');
    expect(options).toHaveLength(1);
    expect(options[0]).toHaveTextContent('Building PRESENT.fast');
  });

  it('matches keywords that are not part of the label', async () => {
    const { user } = renderPalette();
    await openWithShortcut(user);

    await user.type(getSearchInput(), 'articles');

    const options = screen.getAllByRole('option');
    expect(options).toHaveLength(1);
    expect(options[0]).toHaveTextContent('Blog');
  });

  it('highlights the first match after the search changes', async () => {
    const { user } = renderPalette();
    await openWithShortcut(user);

    await user.type(getSearchInput(), 'linked');

    expect(getHighlightedOption()).toHaveTextContent('LinkedIn');
  });

  it('shows an empty message and announces zero results', async () => {
    const { user } = renderPalette();
    await openWithShortcut(user);

    await user.type(getSearchInput(), 'zzzz');

    expect(screen.queryAllByRole('option')).toHaveLength(0);
    expect(screen.getByText('No results for “zzzz”.')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('0 results');
  });

  it('clears the previous search when the palette opens again', async () => {
    const { user } = renderPalette();
    await openWithShortcut(user);
    await user.type(getSearchInput(), 'github');
    await user.keyboard('{Escape}');
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );

    await openWithShortcut(user);

    expect(getSearchInput()).toHaveValue('');
  });
});

describe('focus management', () => {
  it('returns focus to the element that was focused before the shortcut', async () => {
    const { user } = renderPalette();
    const outsideButton = screen.getByRole('button', { name: 'Outside button' });
    outsideButton.focus();

    await openWithShortcut(user);
    await user.keyboard('{Escape}');

    await waitFor(() => expect(outsideButton).toHaveFocus());
  });

  it('returns focus to the trigger button after closing', async () => {
    const { user } = renderPalette();
    const trigger = screen.getByRole('button', {
      name: 'Open command palette',
    });

    await user.click(trigger);
    await waitFor(() => expect(getSearchInput()).toHaveFocus());
    await user.keyboard('{Escape}');

    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it('keeps focus inside the palette while tabbing forwards and backwards', async () => {
    const { user } = renderPalette();
    await openWithShortcut(user);
    const dialog = getDialog();

    for (let press = 0; press < 4; press += 1) {
      await user.tab();
      expect(dialog).toContainElement(document.activeElement as HTMLElement);
    }

    for (let press = 0; press < 4; press += 1) {
      await user.tab({ shift: true });
      expect(dialog).toContainElement(document.activeElement as HTMLElement);
    }
  });

  it('hides the rest of the page from screen readers while open', async () => {
    const { user } = renderPalette();
    await openWithShortcut(user);

    expect(
      screen.queryByRole('button', { name: 'Outside button' }),
    ).not.toBeInTheDocument();
  });
});

describe('accessibility', () => {
  it('names the dialog, the search input, and the result list', async () => {
    const { user } = renderPalette();
    await openWithShortcut(user);

    expect(getDialog()).toHaveAccessibleDescription(/arrow keys/);
    expect(getSearchInput()).toHaveAccessibleName('Search commands');
    expect(getSearchInput()).toHaveAttribute('aria-controls');
    expect(screen.getByRole('listbox')).toBeInTheDocument();
  });

  it('points the input at the highlighted option', async () => {
    const { user } = renderPalette();
    await openWithShortcut(user);

    await user.keyboard('{ArrowDown}');

    expect(getSearchInput()).toHaveAttribute(
      'aria-activedescendant',
      getHighlightedOption()?.id,
    );
  });

  it('tells screen reader users when a link leaves the site', async () => {
    const { user } = renderPalette();
    await openWithShortcut(user);

    const githubOption = screen
      .getAllByRole('option')
      .find(option => option.textContent?.startsWith('GitHub'));

    // jsdom returns an empty accessible name for cmdk options, so this checks
    // the visually hidden hint inside the option instead.
    expect(githubOption).toBeDefined();
    expect(
      within(githubOption as HTMLElement).getByText('(opens in a new tab)'),
    ).toHaveClass('sr-only');
  });
});
