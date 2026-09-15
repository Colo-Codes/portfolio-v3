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
import { useTheme } from 'next-themes';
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
import { Kbd } from '@/components/shared/kbd';
import { trackEvent } from '@/lib/analytics';
import { getHashSectionId, scrollToSection } from '@/lib/navigation';
import { cn } from '@/lib/utils';
import {
  buildCommands,
  commandGroups,
  filterCommand,
  opensInNewTab,
  type CommandEntry,
  type PaletteCommand,
} from './commands';
import { isPaletteShortcut } from './shortcut';

interface CommandPaletteContextValue {
  isOpen: boolean;
  open: () => void;
}

const CommandPaletteContext = createContext<CommandPaletteContextValue | null>(
  null,
);

/** Returns the palette's open state and `open()`. Must be used inside `CommandPaletteProvider`. */
export function useCommandPalette() {
  const context = useContext(CommandPaletteContext);
  if (!context) {
    throw new Error(
      'useCommandPalette must be used inside CommandPaletteProvider',
    );
  }
  return context;
}

interface CommandPaletteProviderProps {
  projects: CommandEntry[];
  posts: CommandEntry[];
  children: ReactNode;
}

/**
 * Renders the command palette dialog, registers the Cmd/Ctrl+K shortcut and
 * shares the open state with its children (e.g. the navbar trigger).
 */
export function CommandPaletteProvider({
  projects,
  posts,
  children,
}: CommandPaletteProviderProps) {
  const [isOpen, setIsOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const { resolvedTheme, setTheme } = useTheme();
  // Element focused before the palette opened, restored when it closes.
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  // Home section to focus once the dialog has closed, instead of restoring
  // focus to the element that opened the palette.
  const pendingSectionRef = useRef<string | null>(null);

  const commands = useMemo(
    () => buildCommands({ projects, posts, theme: resolvedTheme }),
    [projects, posts, resolvedTheme],
  );
  const commandsById = useMemo(
    () => new Map(commands.map(command => [command.id, command])),
    [commands],
  );

  useEffect(() => {
    /** Toggles the palette when the shortcut is pressed anywhere on the page. */
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!isPaletteShortcut(event)) return;
      event.preventDefault();
      setIsOpen(open => !open);
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  /** Opens the palette. Exposed to consumers through context. */
  const open = useCallback(() => setIsOpen(true), []);
  const contextValue = useMemo(() => ({ isOpen, open }), [isOpen, open]);

  /** Tracks the command, performs its action and closes the palette. */
  const runCommand = (command: PaletteCommand) => {
    if (command.track) trackEvent(command.track.event, command.track.data);

    const { action } = command;
    switch (action.type) {
      case 'navigate': {
        const sectionId = getHashSectionId(action.href);
        if (sectionId && pathname === '/') {
          pendingSectionRef.current = sectionId;
        } else {
          router.push(action.href);
        }
        break;
      }
      case 'external':
        if (opensInNewTab(action)) {
          window.open(action.href, '_blank', 'noopener,noreferrer');
        } else {
          window.location.href = action.href;
        }
        break;
      case 'set-theme':
        setTheme(action.theme);
        break;
    }

    setIsOpen(false);
  };

  /**
   * Records the element that had focus when the palette opened. Runs before
   * Radix moves focus into the dialog.
   */
  const handleOpenAutoFocus = () => {
    restoreFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
  };

  /**
   * Moves focus back to the recorded element, or to the target home section.
   * Radix's modal dialog only returns focus to a `DialogTrigger`, and this
   * dialog is opened without one, so focus is restored here instead.
   */
  const handleCloseAutoFocus = (event: Event) => {
    event.preventDefault();

    const sectionId = pendingSectionRef.current;
    const previouslyFocused = restoreFocusRef.current;
    pendingSectionRef.current = null;
    restoreFocusRef.current = null;

    if (sectionId) {
      if (!scrollToSection(sectionId, { focus: true })) {
        window.location.hash = sectionId;
      }
      return;
    }

    if (previouslyFocused?.isConnected) {
      previouslyFocused.focus({ preventScroll: true });
    }
  };

  /** cmdk filter: looks up the command by its id (the item value) and scores it. */
  const filter = (value: string, search: string) => {
    const command = commandsById.get(value);
    return command ? filterCommand(command, search) : 0;
  };

  return (
    <CommandPaletteContext.Provider value={contextValue}>
      {children}
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent
          onOpenAutoFocus={handleOpenAutoFocus}
          onCloseAutoFocus={handleCloseAutoFocus}
          className='top-[12vh] translate-y-0 gap-0 overflow-hidden p-0 sm:max-w-xl'>
          <DialogTitle className='sr-only'>Command palette</DialogTitle>
          <DialogDescription className='sr-only'>
            Search pages, case studies, blog posts and links. Use the up and
            down arrow keys to move through results, Enter to open one, and
            Escape to close.
          </DialogDescription>
          <Command
            label='Search commands'
            loop
            // Ctrl+J/K/N/P would clash with the Ctrl+K toggle.
            vimBindings={false}
            filter={filter}
            className='rounded-none bg-background **:data-[slot=command-input-wrapper]:h-12'>
            <CommandInput
              placeholder='Search pages, projects, posts…'
              className='h-12 pr-8 text-base'
            />
            <CommandList className='max-h-[min(60vh,26rem)] border-t border-border'>
              <CommandEmpty className='py-10 text-center text-sm text-muted-foreground'>
                No results found.
              </CommandEmpty>
              {commandGroups.map(group => {
                const items = commands.filter(
                  command => command.group === group.id,
                );
                if (items.length === 0) return null;

                return (
                  <CommandGroup key={group.id} heading={group.heading}>
                    {items.map(command => (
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
            <div
              aria-hidden='true'
              className='hidden items-center gap-4 border-t border-border px-4 py-2 text-xs text-muted-foreground sm:flex'>
              <span className='flex items-center gap-1'>
                <Kbd>↑</Kbd>
                <Kbd>↓</Kbd>
                navigate
              </span>
              <span className='flex items-center gap-1'>
                <Kbd>↵</Kbd>
                open
              </span>
              <span className='flex items-center gap-1'>
                <Kbd>esc</Kbd>
                close
              </span>
            </div>
            <ResultsAnnouncer />
          </Command>
        </DialogContent>
      </Dialog>
    </CommandPaletteContext.Provider>
  );
}

interface PaletteItemProps {
  command: PaletteCommand;
  onSelect: (command: PaletteCommand) => void;
}

/** A single palette option: icon, label, optional hint and external-link marker. */
function PaletteItem({ command, onSelect }: PaletteItemProps) {
  const Icon = command.icon;
  const isExternal = command.action.type === 'external';

  return (
    <CommandItem
      value={command.id}
      onSelect={() => onSelect(command)}
      className='group relative cursor-pointer py-2.5 pl-3 before:absolute before:inset-y-2 before:left-0 before:w-0.5 before:rounded-full before:bg-primary before:opacity-0 data-[selected=true]:before:opacity-100'>
      <Icon className='size-4 text-muted-foreground group-data-[selected=true]:text-primary' />
      <span className='truncate'>{command.label}</span>
      {command.hint && (
        <span className='ml-auto truncate font-mono text-xs text-muted-foreground'>
          {command.hint}
        </span>
      )}
      {isExternal && (
        <ArrowUpRight
          className={cn(
            'size-3.5 text-muted-foreground',
            !command.hint && 'ml-auto',
          )}
        />
      )}
      {opensInNewTab(command.action) && (
        <span className='sr-only'>(opens in a new tab)</span>
      )}
    </CommandItem>
  );
}

/** Announces the number of matches while typing, since focus stays in the input. */
function ResultsAnnouncer() {
  const search = useCommandState(state => state.search);
  const count = useCommandState(state => state.filtered.count);

  return (
    <div role='status' aria-live='polite' aria-atomic='true' className='sr-only'>
      {search ? `${count} ${count === 1 ? 'result' : 'results'}` : ''}
    </div>
  );
}
