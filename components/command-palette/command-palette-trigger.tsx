'use client';

import { useSyncExternalStore, type MouseEvent } from 'react';
import { Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Kbd } from '@/components/shared/kbd';
import { cn } from '@/lib/utils';
import { useCommandPalette } from './command-palette';
import { getShortcutLabel } from './shortcut';

/** No-op store subscription: the platform never changes after load. */
const subscribe = () => () => {};

/** Navbar search button that opens the command palette and shows the shortcut hint. */
export function CommandPaletteTrigger({ className }: { className?: string }) {
  const { isOpen, open } = useCommandPalette();
  // The platform is only known in the browser, so the hint is skipped during SSR.
  const shortcutLabel = useSyncExternalStore(
    subscribe,
    () => getShortcutLabel(navigator.userAgent),
    () => null,
  );

  /** Focuses the button, then opens the palette. */
  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    // Safari doesn't focus buttons on click. Focus it so the dialog restores
    // focus here when it closes.
    event.currentTarget.focus();
    open();
  };

  return (
    <Button
      variant='ghost'
      onClick={handleClick}
      aria-label='Search site'
      aria-haspopup='dialog'
      aria-expanded={isOpen}
      aria-keyshortcuts='Meta+K Control+K'
      className={cn(
        'h-9 gap-2 px-2 text-muted-foreground hover:text-cyan hover:bg-cyan/20 hover:cursor-pointer',
        className,
      )}>
      <Search className='size-5' />
      {shortcutLabel && (
        <Kbd className='hidden md:inline-flex'>{shortcutLabel}</Kbd>
      )}
    </Button>
  );
}
