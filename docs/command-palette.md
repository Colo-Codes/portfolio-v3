# Command palette

Press Cmd + K on macOS or Ctrl + K on Windows and Linux to open the command palette on any page. The search button in the navbar opens the same palette, and it is the only way to open it on touch devices.

The code lives in `components/command-palette/`:

| File | Contents |
| --- | --- |
| `commands.ts` | Command definitions, group order, and the search filter |
| `command-palette.tsx` | `CommandPaletteProvider`: the shortcut, the dialog, running commands, and focus restore |
| `command-palette-trigger.tsx` | The navbar search button |
| `commands.test.ts` | Unit tests for command definitions and the filter |
| `command-palette.test.tsx` | Component tests for the keyboard, filtering, focus, and accessibility |

`app/layout.tsx` renders `CommandPaletteProvider` around every page. The palette is built on the shadcn `Command` component, which wraps [cmdk](https://github.com/pacocoursey/cmdk), and on the shadcn `Dialog` component, which wraps Radix Dialog.

## How commands are defined

`buildCommands()` in `commands.ts` returns a flat array of `PaletteCommand` objects:

```ts
interface PaletteCommand {
  id: string; // unique, also used as the cmdk item value
  label: string; // text shown in the list
  group: CommandGroupId; // which heading the command appears under
  icon: ComponentType<{ className?: string }>;
  action:
    | { type: 'navigate'; href: string } // a page on this site
    | { type: 'external'; href: string }; // another site or a mailto: link
  keywords?: string[]; // extra search terms that are not in the label
}
```

The array has three sources:

- Fixed commands for Home, Blog, Projects, About, and the two contact commands are written in `buildCommands()`.
- One command for each case study and each blog post is generated from the `projects` and `posts` props. `app/layout.tsx` reads these from `content/` and passes only each entry's `slug` and `title`, so Markdown bodies never reach the client bundle.
- Social commands are generated from `SOCIAL_LINKS` in `lib/constants.ts`. The footer reads the same list, so a new social link appears in both places.

`COMMAND_GROUPS` sets the group headings and the order in which the groups appear. A group with no commands is not rendered.

Running a command depends on its action type:

- A `navigate` command closes the palette first. After the dialog finishes closing, the command calls `router.push(href)`. One case is different: a home page section link such as `/#about`, run while the user is already on the home page. That command scrolls to the section with `scrollToHomeSection()` from `lib/hash-navigation.ts`, which the navbar links also use.
- An `external` command opens a new tab with `noopener,noreferrer`, or sets `window.location.href` for a `mailto:` link, before the palette closes.

## How search works

cmdk calls `filterCommand(value, search, keywords)` for every item each time the search text changes. The item's `value` is the command `id`, and the item's `keywords` come from `getSearchKeywords()`, which puts the label first and then the command's own keywords.

`filterCommand()` returns a score:

- **0** hides the command. This happens when any search term is missing.
- **1** shows the command. Every term, split on spaces, appears somewhere in the label, the keywords, or the id.
- **2** shows the command and ranks it higher. The label starts with the whole search text.

Before comparing, the filter lowercases the text and removes accents. As a result, `ABOUT` and `abóut` both match About. The cmdk library sorts the visible commands by score, and commands with the same score keep their defined order.

When no command matches, the palette shows "No results for" followed by the search text.

## How keyboard navigation works

| Key | Result |
| --- | --- |
| Cmd + K or Ctrl + K | Opens the palette, or closes it when it is open |
| Up and Down arrows | Move the highlight to the previous or next command, and wrap from the last command to the first |
| Enter | Runs the highlighted command |
| Escape | Closes the palette without running a command |
| Tab and Shift + Tab | Move between the search input and the close button |

The shortcut listener is attached to `document`, so it works wherever focus is on the page, including inside the contact form. The listener calls `preventDefault()` because Ctrl + K moves focus to the browser's search bar in Chrome and Firefox.

Focus stays in the search input the whole time. The cmdk library tracks the highlighted command separately from focus. The user can type and use the arrow keys without moving focus.

The cmdk library highlights the first visible command when the palette opens and each time the search changes. The highlighted item gets `data-selected="true"` and `aria-selected="true"`. The item's `data-selected` styles show a primary-coloured left border, a tinted background, and a primary-coloured icon.

The navbar button shows `⌘K` on Apple devices and `Ctrl K` everywhere else. The button reads the platform after hydration, so the hint appears a moment after the page loads.

## How focus management works

Radix Dialog handles the focus trap. While the palette is open:

- Focus moves to the search input when the palette opens.
- Tab and Shift + Tab cycle through the elements inside the dialog and never leave it.
- Radix sets `aria-hidden` on the rest of the page, and it blocks page scrolling.

Radix Dialog only returns focus to its own `DialogTrigger` when it closes. The keyboard shortcut has no trigger, so `CommandPaletteProvider` handles focus restore itself:

1. `openPalette()` stores `document.activeElement` before the dialog opens. That element is the navbar button after a click, or whatever element had focus when the user pressed the shortcut.
2. When the dialog closes, `handleCloseAutoFocus()` calls `event.preventDefault()`, which stops Radix from moving focus.
3. If the stored element is still in the document, `handleCloseAutoFocus()` focuses it with `preventScroll: true`, so the page does not jump back to that element.
4. `handleCloseAutoFocus()` then runs any pending `navigate` command.

## How accessibility is handled

- The dialog has `role="dialog"`, and it is named "Command palette" by a visually hidden `DialogTitle`. A visually hidden `DialogDescription` tells screen reader users which keys to use.
- cmdk gives the search input `role="combobox"`, an accessible name from the `label` prop ("Search commands"), `aria-controls` pointing at the list, and `aria-activedescendant` pointing at the highlighted option. Screen readers announce each highlighted command even though focus stays in the input.
- The list has `role="listbox"`, each command has `role="option"` with `aria-selected`, and each group heading labels its group.
- cmdk does not announce how many results a search returns. A visually hidden `role="status"` region announces "3 results", "1 result", or "0 results" after each search change.
- External commands include visually hidden text, "(opens in a new tab)" or "(opens your email app)", after the label. The arrow icon beside the label is `aria-hidden`.
- The navbar button has `aria-label="Open command palette"`, `aria-haspopup="dialog"`, and `aria-keyshortcuts="Meta+K Control+K"`.
- The key hints at the bottom of the palette are `aria-hidden`, because `DialogDescription` already gives screen reader users the same information.

## How to add a command

1. Add an object to the array returned by `buildCommands()` in `components/command-palette/commands.ts`. Give it a unique `id` and pick an icon from `lucide-react` or `components/shared/brand-icons.tsx`.
2. Add `keywords` for words people might search for that are not in the label.
3. If the command needs a new heading, add an entry to `COMMAND_GROUPS` at the position where the group should appear.
4. If the command runs something other than a link, add a new action type to `CommandAction` and handle it in `runCommand()` in `command-palette.tsx`.
5. Run `pnpm test`.

For example, a command that opens the Claude Code category on the blog:

```ts
{
  id: 'nav-blog-claude-code',
  label: 'Claude Code articles',
  group: 'navigation',
  icon: Newspaper,
  action: { type: 'navigate', href: '/blog?category=Claude%20Code' },
  keywords: ['ai', 'agents'],
},
```

A new social link needs no palette change. Add it to `SOCIAL_LINKS` in `lib/constants.ts`, and add its icon to `socialIcons` in `commands.ts` if one exists. Without an icon entry, the command shows the `AtSign` icon.

## Limitations and edge cases

- **Content updates:** `app/layout.tsx` builds the case study and blog post lists when the layout renders. In production that happens at build time, so a new `content/` folder appears in the palette after the next deploy.
- **Search matching:** each search term must appear as an exact substring. A typo such as `prsent` finds nothing, because the filter does not do fuzzy matching.
- **Shortcut conflicts:** the shortcut replaces the browser's Ctrl + K search bar shortcut while the page has focus. It does nothing when focus is in the browser's address bar. The listener ignores the shortcut when Shift or Alt is also held, when the key is auto-repeating, and while an input method editor is composing text.
- **Focus after page navigation:** when a command opens a different page, the stored element is removed with the old page, so focus is not restored. The Next.js route announcer tells screen reader users about the new page.
- **Focus after a same-page section command:** on the home page, About and "Send a message" scroll to their section. Focus returns to the previously focused element, not to the section. The next Tab press continues from that element.
- **Navigation delay:** `navigate` commands run after the dialog's close animation, which takes about 200 ms. The delay exists because Radix blocks page scrolling while the dialog is open. A section scroll that started earlier would not move the page.
- **External links:** a pop-up blocker can still block the new tab. The email command does nothing visible when the device has no email app.
- **Analytics:** the palette sends no Umami events. The footer and contact section links send `social-click` and `contact-email-click` events, so clicks from the palette are not counted.
- **Test environment:** the component tests run in jsdom, which has no layout, no CSS animations, and no real screen reader. `vitest.setup.ts` stubs `ResizeObserver` and `Element.scrollIntoView` because cmdk calls them. Check visual highlight styles and real screen reader output in a browser.

## Running the tests

```bash
pnpm test         # run all Vitest tests once
pnpm test:watch   # rerun tests when files change
```

Vitest only picks up `*.test.ts` and `*.test.tsx` files. The older `lib/markdown/media.test.mjs` uses `node:test`, so run it with `node --test lib/markdown/media.test.mjs`.
