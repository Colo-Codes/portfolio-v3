# Command palette

A site-wide command palette for jumping to pages, case studies, blog posts, contact options and social links. Open it with <kbd>⌘K</kbd> / <kbd>Ctrl K</kbd> or the search button in the navbar.

It's built on the shadcn/ui `Command` and `Dialog` primitives, which wrap [cmdk](https://github.com/pacocoursey/cmdk) (search, highlighting, listbox semantics) and [Radix Dialog](https://www.radix-ui.com/primitives/docs/components/dialog) (modal behaviour, focus trap, focus restore).

| File | Responsibility |
| --- | --- |
| `components/command-palette/commands.ts` | Command types, `buildCommands()`, group order, `filterCommand()` |
| `components/command-palette/shortcut.ts` | Shortcut matching and the platform-specific hint label |
| `components/command-palette/command-palette.tsx` | `CommandPaletteProvider`: global shortcut, dialog, running commands, focus handoff |
| `components/command-palette/command-palette-trigger.tsx` | Navbar button |
| `lib/site.ts` | Nav items, email and social links shared with the navbar, footer, hero and contact section |
| `lib/navigation.ts` | `scrollToSection()` shared with the navbar |
| `app/layout.tsx` | Mounts the provider and passes it project and post titles |

## How commands are defined

A command is plain data:

```ts
interface PaletteCommand {
  id: string;             // unique and stable, e.g. 'project:agent-harness'
  label: string;          // visible text, searched
  hint?: string;          // secondary text on the right, searched
  group: CommandGroupId;  // which heading it appears under
  icon: CommandIcon;
  action: CommandAction;
  keywords?: string[];    // invisible search terms, e.g. 'twitter' for X
  track?: { event: string; data?: UmamiEventData };
}

type CommandAction =
  | { type: 'navigate'; href: string }                 // '/blog' or '/#about'
  | { type: 'external'; href: string }                 // https: opens a new tab, mailto: opens the mail client
  | { type: 'set-theme'; theme: 'light' | 'dark' };
```

`buildCommands({ projects, posts, theme })` returns the full list. Groups render in the order defined by `commandGroups`:

1. **Navigation**: generated from `navItems` in `lib/site.ts`, so it always matches the navbar.
2. **Case studies**: one per project.
3. **Blog posts**: one per post.
4. **Contact & social**: contact form section, email, LinkedIn, GitHub and X from `lib/site.ts`.
5. **Preferences**: theme toggle. Its label depends on the resolved theme.

The data layer (`lib/data/`) is server-only, so the root layout reads projects and posts and passes only `{ slug, title }` to the client provider. Keeping the actions as data (rather than callbacks) keeps the props serialisable and `buildCommands` pure and easy to test.

`CommandPaletteProvider` runs commands in `runCommand()`. It sends the Umami event if `track` is set (same event names as the rest of the site, with `location: 'command-palette'`), performs the action and closes the dialog.

## How search works

Every item's cmdk `value` is its `id`, so two commands with the same title never collide. The provider gives cmdk a custom `filter` that looks up the command by id and calls `filterCommand()`. That function runs cmdk's own `defaultFilter` (the `command-score` fuzzy matcher) over the label, with `keywords` and `hint` as extra terms.

- Matching is case-insensitive and fuzzy: characters must appear in order but not necessarily next to each other.
- A score of `0` hides an item. cmdk sorts the remaining items by score, and groups by their best item.
- Groups with no matches are hidden, and **No results found.** shows when nothing matches.
- The first match is highlighted automatically after each keystroke.
- The search box is uncontrolled and unmounts with the dialog, so it's empty every time the palette opens.

## How keyboard navigation works

| Key | Behaviour | Handled by |
| --- | --- | --- |
| <kbd>⌘K</kbd> / <kbd>Ctrl K</kbd> | Toggle the palette from anywhere, including form fields | `document` listener + `isPaletteShortcut()` |
| <kbd>↑</kbd> <kbd>↓</kbd> | Move the highlight. Wraps at both ends (`loop`) | cmdk |
| <kbd>Home</kbd> <kbd>End</kbd> | Jump to the first / last item | cmdk |
| <kbd>Enter</kbd> | Run the highlighted command | cmdk `onSelect` → `runCommand()` |
| <kbd>Esc</kbd> | Close | Radix Dialog |
| <kbd>Tab</kbd> / <kbd>Shift Tab</kbd> | Cycle between the search input and the close button | Radix focus trap |

Both modifiers are accepted on every OS, so an external keyboard or remote desktop still works. The shortcut is ignored if <kbd>Shift</kbd> or <kbd>Alt</kbd> is also held. cmdk's `vimBindings` (<kbd>Ctrl J/K/N/P</kbd>) are turned off because <kbd>Ctrl K</kbd> would clash with the toggle.

Keyboard focus never leaves the input while you browse results. The highlighted item is tracked with `aria-activedescendant` (see below), which is the standard combobox pattern.

## How focus management works

Radix Dialog handles moving focus in and trapping it. The provider handles moving it back out:

1. **On open**, `onOpenAutoFocus` records `document.activeElement` in `restoreFocusRef`. It runs before Radix moves focus, so this is the element the visitor was on. Radix then focuses the first focusable element, the search input.
2. **While open**, Radix's `FocusScope` wraps <kbd>Tab</kbd> and <kbd>Shift Tab</kbd> inside the dialog. Content outside the dialog is marked `aria-hidden`, and page scroll is locked.
3. **On close** (Escape, overlay click, close button, the shortcut, or after running a command), `onCloseAutoFocus` cancels Radix's default and focuses the recorded element again with `preventScroll`. It skips this if the element has since been removed from the DOM.

Why restore it manually? Radix's modal dialog cancels its own "restore previous focus" behaviour and instead focuses its `DialogTrigger`. This palette is opened by a keyboard shortcut and a controlled button, not a `DialogTrigger`, so without this step focus would drop to `<body>`.

Two special cases:

- **Opening with a click.** Safari doesn't focus buttons when clicked, so `document.activeElement` would be `<body>` when the palette opens. `CommandPaletteTrigger` focuses itself before opening, so focus returns to the button.
- **In-page sections.** When a command targets a home section (`/#about`, `/#contact`) and you're already on `/`, restoring focus to the old element would scroll the page back to it. `runCommand()` records the section instead. `onCloseAutoFocus` then smooth-scrolls to the section, gives it `tabindex="-1"` and focuses it (with `preventScroll`). Screen reader and keyboard users continue from the section they asked for.

## How accessibility is handled

- **Dialog semantics.** Radix renders `role="dialog"` with `aria-modal`. A visually hidden `DialogTitle` ("Command palette") names it. A visually hidden `DialogDescription` explains the arrow/Enter/Escape controls. The visible key hints in the footer are `aria-hidden` because they repeat the description.
- **Combobox pattern.** cmdk renders the input as `role="combobox"` with `aria-expanded`, `aria-controls` pointing at a `role="listbox"`, and `aria-activedescendant` pointing at the highlighted `role="option"`, which has `aria-selected="true"`. The input is labelled "Search commands". Each group is a `role="group"` labelled by its heading.
- **Result count.** Focus stays in the input, so a polite `role="status"` live region announces "N results" as you type.
- **Link context.** Items that open a new tab include visually hidden "(opens in a new tab)" text. Decorative icons are `aria-hidden`.
- **Highlight not shown by colour alone.** The selected item gets the accent background, a primary-coloured bar on its left edge and a primary icon. All colours come from theme tokens, so it works in light and dark mode.
- **Trigger.** The navbar button has `aria-label="Search site"`, `aria-haspopup="dialog"`, `aria-expanded` and `aria-keyshortcuts="Meta+K Control+K"`. The <kbd>⌘K</kbd> hint renders only after hydration, to avoid a server/client mismatch.

## How to add a new command

**A one-off command** (e.g. a link to a CV): add an entry to the array returned by `buildCommands()` in `commands.ts`.

```ts
{
  id: 'contact:cv',
  label: 'Download CV',
  group: 'contact',
  icon: FileDown,
  keywords: ['resume', 'curriculum'],
  action: { type: 'external', href: '/cv.pdf' },
},
```

**A new group**: add its id to `CommandGroupId` and an entry to `commandGroups` at the position it should appear.

**A new kind of behaviour** (e.g. copying the email to the clipboard):

1. Add a variant to `CommandAction`, e.g. `{ type: 'copy'; text: string }`.
2. Handle it in the `switch` in `runCommand()` in `command-palette.tsx`.
3. If the action leaves the page, decide whether focus should be restored (the default) or moved somewhere else in `handleCloseAutoFocus`.

**Commands generated from content**: read the data in `app/layout.tsx`, pass the minimum fields to `CommandPaletteProvider` as a new prop, and map them in `buildCommands()`.

**Links shared with the rest of the site**: add them to `lib/site.ts` instead of hardcoding them in the command.

Then add a case to `commands.test.ts` (and `command-palette.test.tsx` for new behaviour) and run `pnpm test`.

## Tests

```bash
pnpm test
```

- `commands.test.ts`: command generation, unique ids, theme label, filtering, shortcut matching and labels.
- `command-palette.test.tsx`: renders the real provider and trigger with Testing Library and `user-event`, and mocks `next/navigation` and `next-themes`. It covers opening, toggling and closing with the keyboard, arrow navigation with wrapping, Enter, filtering by label/keyword/hint, empty state and result announcements, focus trap, focus restore (keyboard and click), `aria-hidden` on the page, in-page section focus, and the ARIA wiring.

## Limitations and edge cases

- **Content list is fixed per render.** Project and post titles come from the root layout. A new post appears only after the page is rendered again (on the next request in dev, or after a rebuild for a static deploy).
- **The shortcut overrides the browser.** <kbd>Ctrl K</kbd> focuses the browser's search bar in Chrome and Firefox on Windows and Linux. The palette calls `preventDefault()`, so that browser shortcut doesn't work on this site. The shortcut also works while typing in the contact form.
- **Focus after route changes.** When a command navigates to another page, the element that had focus unmounts, so focus falls back to `<body>`. Next.js's route announcer reads the new page title.
- **Home sections from other pages** use `router.push('/#about')` and rely on the browser's hash scrolling, not the focus handoff described above.
- **`mailto:`** does nothing visible if the visitor has no mail client configured.
- **Theme label before hydration.** `resolvedTheme` is undefined until `next-themes` mounts, so the command assumes the site default (dark).
- **Platform detection** for the <kbd>⌘K</kbd> / <kbd>Ctrl K</kbd> hint uses the user agent. Both shortcuts work regardless of the label.
- **Fuzzy matching** can return loose matches for very short queries. Results are still ranked by score.
- **Test environment.** jsdom has no layout or animation, so `vitest.setup.ts` stubs `ResizeObserver` and `scrollIntoView`. The visual highlight isn't tested; `aria-selected` is.
