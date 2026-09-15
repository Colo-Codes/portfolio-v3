'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useCommandState } from 'cmdk';
import { ArrowUpRight } from 'lucide-react';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';
import { scrollToHomeSection } from '@/lib/hash-navigation';
import {
  COMMAND_GROUPS,
  buildCommands,
  filterCommand,
  getSearchKeywords,
  type CommandSource,
  type PaletteCommand,
} from './commands';

interface CommandPaletteContextValue {
  open: () => void;
}

const CommandPaletteContext = createContext<CommandPaletteContextValue | null>(
  null,
);

/**
 * Returns the `open` function for the command palette. Throws when the
 * calling component is not inside `CommandPaletteProvider`.
 */
export function useCommandPalette() {
  const context = useContext(CommandPaletteContext);
  if (!context) {
    throw new Error(
      'useCommandPalette must be used inside CommandPaletteProvider',
    );
  }
  return context;
}

/** Returns true for Cmd + K or Ctrl + K pressed without Shift or Alt. */
export const isPaletteShortcut = (event: KeyboardEvent) =>
  (event.metaKey || event.ctrlKey) &&
  !event.altKey &&
  !event.shiftKey &&
  event.key.toLowerCase() === 'k';

interface CommandPaletteProviderProps {
  projects: CommandSource[];
  posts: CommandSource[];
  children: ReactNode;
}

/**
 * Renders `children` and the command palette dialog. The provider listens for
 * Cmd + K and Ctrl + K on the whole document. Components inside the provider
 * can open the palette with `useCommandPalette`.
 */
export function CommandPaletteProvider({
  projects,
  posts,
  children,
}: CommandPaletteProviderProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const router = useRouter();
  const pathname = usePathname();
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const pendingHrefRef = useRef<string | null>(null);

  const commands = useMemo(
    () => buildCommands({ projects, posts }),
    [projects, posts],
  );

  /**
   * Records the focused element, clears the search, and opens the palette.
   * Radix Dialog only returns focus to a `DialogTrigger`. The keyboard
   * shortcut has no trigger, so `handleCloseAutoFocus` uses the recorded
   * element instead.
   */
  const openPalette = useCallback(() => {
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    setSearch('');
    setIsOpen(true);
  }, []);

  useEffect(() => {
    /**
     * Opens or closes the palette when Cmd + K or Ctrl + K is pressed. Key
     * repeats and input method composition do not toggle the palette.
     */
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!isPaletteShortcut(event) || event.repeat || event.isComposing) {
        return;
      }
      // Ctrl + K focuses the address bar search in some browsers.
      event.preventDefault();
      if (isOpen) {
        setIsOpen(false);
      } else {
        openPalette();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, openPalette]);

  /**
   * Receives open and close requests from Radix Dialog, such as Escape or a
   * click on the overlay. Opening goes through `openPalette` so the focused
   * element is recorded.
   */
  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) {
      openPalette();
    } else {
      setIsOpen(false);
    }
  };

  /**
   * Runs the selected command and closes the palette. An external link opens
   * right away. A page link is stored, and `handleCloseAutoFocus` opens it.
   */
  const runCommand = (command: PaletteCommand) => {
    const { action } = command;

    if (action.type === 'external') {
      // Browsers block pop-ups that are not opened during the key or click
      // event, so external links open before the dialog starts closing.
      if (action.href.startsWith('mailto:')) {
        window.location.href = action.href;
      } else {
        window.open(action.href, '_blank', 'noopener,noreferrer');
      }
    } else {
      // Radix locks page scrolling while the dialog is open. Navigation waits
      // for the close so a same-page section scroll is not blocked.
      pendingHrefRef.current = action.href;
    }

    setIsOpen(false);
  };

  /**
   * Runs after the dialog finishes closing. Calling `preventDefault` stops
   * Radix Dialog from moving focus. This handler then returns focus to the
   * element recorded by `openPalette` and opens any stored page link.
   */
  const handleCloseAutoFocus = (event: Event) => {
    event.preventDefault();

    const previousFocus = previousFocusRef.current;
    previousFocusRef.current = null;
    if (previousFocus?.isConnected) {
      previousFocus.focus({ preventScroll: true });
    }

    const href = pendingHrefRef.current;
    pendingHrefRef.current = null;
    if (href && !scrollToHomeSection(href, pathname)) {
      router.push(href);
    }
  };

  return (
    <CommandPaletteContext.Provider value={{ open: openPalette }}>
      {children}
      <Dialog open={isOpen} onOpenChange={handleOpenChange}>
        <DialogContent
          onCloseAutoFocus={handleCloseAutoFocus}
          className='top-[12%] translate-y-0 gap-0 overflow-hidden p-0 sm:max-w-xl'>
          <DialogTitle className='sr-only'>Command palette</DialogTitle>
          <DialogDescription className='sr-only'>
            Search for a page, case study, blog post, or link. Use the up and
            down arrow keys to move through the results, Enter to open the
            highlighted result, and Escape to close.
          </DialogDescription>
          <Command
            label='Search commands'
            loop
            filter={filterCommand}
            className='rounded-none'>
            <CommandInput
              value={search}
              onValueChange={setSearch}
              placeholder='Search pages, case studies, and links…'
              className='h-12 pr-8 text-base'
            />
            <CommandList className='max-h-[min(60vh,26rem)] p-1'>
              <CommandEmpty className='py-8 text-center text-sm text-muted-foreground'>
                No results for “{search}”.
              </CommandEmpty>
              {COMMAND_GROUPS.map(group => {
                const groupCommands = commands.filter(
                  command => command.group === group.id,
                );
                if (groupCommands.length === 0) return null;

                return (
                  <CommandGroup key={group.id} heading={group.heading}>
                    {groupCommands.map(command => (
                      <PaletteItem
                        key={command.id}
                        command={command}
                        onSelect={runCommand}
                      />
                    ))}
                  </CommandGroup>
                );
              })}
            </CommandList>
            <ResultCountStatus />
            <div
              aria-hidden='true'
              className='hidden items-center gap-4 border-t border-border px-3 py-2 text-xs text-muted-foreground sm:flex'>
              <span className='flex items-center gap-1'>
                <Kbd>↑</Kbd>
                <Kbd>↓</Kbd>
                to move
              </span>
              <span className='flex items-center gap-1'>
                <Kbd>↵</Kbd>
                to open
              </span>
              <span className='flex items-center gap-1'>
                <Kbd>esc</Kbd>
                to close
              </span>
            </div>
          </Command>
        </DialogContent>
      </Dialog>
    </CommandPaletteContext.Provider>
  );
}

/**
 * Renders one command as a cmdk option. An external link also gets hidden
 * text that tells screen reader users where the link opens.
 */
function PaletteItem({
  command,
  onSelect,
}: {
  command: PaletteCommand;
  onSelect: (command: PaletteCommand) => void;
}) {
  const Icon = command.icon;
  const { action } = command;
  const externalHint =
    action.type !== 'external'
      ? null
      : action.href.startsWith('mailto:')
        ? '(opens your email app)'
        : '(opens in a new tab)';

  return (
    <CommandItem
      value={command.id}
      keywords={getSearchKeywords(command)}
      onSelect={() => onSelect(command)}
      className='cursor-pointer gap-3 rounded-none border-l-2 border-transparent px-3 py-2.5 data-[selected=true]:border-primary data-[selected=true]:bg-primary/10 data-[selected=true]:text-foreground data-[selected=true]:[&_svg]:text-primary'>
      <Icon className='size-4 text-muted-foreground' />
      <span className='truncate'>{command.label}</span>
      {externalHint && (
        <>
          <ArrowUpRight
            aria-hidden='true'
            className='ml-auto size-3.5 text-muted-foreground'
          />
          {/* Without the space, accessible names join the label and hint. */}
          <span className='sr-only'>{` ${externalHint}`}</span>
        </>
      )}
    </CommandItem>
  );
}

/**
 * Announces the number of search results to screen readers, because the cmdk
 * library does not announce it.
 */
function ResultCountStatus() {
  const search = useCommandState(state => state.search);
  const count = useCommandState(state => state.filtered.count);

  return (
    <p role='status' aria-live='polite' className='sr-only'>
      {search ? `${count} ${count === 1 ? 'result' : 'results'}` : ''}
    </p>
  );
}

/** Renders a key name in the hint bar at the bottom of the palette. */
function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className='rounded-sm border border-border bg-muted px-1.5 py-0.5 font-mono text-[0.7rem] leading-none text-foreground'>
      {children}
    </kbd>
  );
}
