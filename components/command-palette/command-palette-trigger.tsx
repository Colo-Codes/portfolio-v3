'use client';

import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useCommandPalette } from './command-palette';

/** Returns true on macOS and iOS, where the shortcut hint shows ⌘ instead of Ctrl. */
const isApplePlatform = () =>
  /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent);

/**
 * Renders the navbar button that opens the command palette. Touch devices
 * have no keyboard shortcut, so this button is their only way to open the
 * palette.
 */
export function CommandPaletteTrigger() {
  const { open } = useCommandPalette();
  // The platform is unknown during server rendering, so the hint appears
  // after mount to avoid a hydration mismatch.
  const [shortcutHint, setShortcutHint] = useState<string | null>(null);

  useEffect(() => {
    setShortcutHint(isApplePlatform() ? '⌘K' : 'Ctrl K');
  }, []);

  return (
    <Button
      type='button'
      variant='ghost'
      onClick={open}
      aria-label='Open command palette'
      aria-haspopup='dialog'
      aria-keyshortcuts='Meta+K Control+K'
      className='h-9 gap-2 px-2 text-muted-foreground hover:text-cyan hover:bg-cyan/20 hover:cursor-pointer'>
      <Search className='h-5 w-5' aria-hidden='true' />
      {shortcutHint && (
        <kbd
          aria-hidden='true'
          className='hidden rounded-sm border border-border px-1.5 py-0.5 font-mono text-xs leading-none md:inline'>
          {shortcutHint}
        </kbd>
      )}
    </Button>
  );
}
