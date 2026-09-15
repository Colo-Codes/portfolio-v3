import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

/** Renders a keyboard key hint, e.g. `⌘K` or `esc`. */
export function Kbd({ className, ...props }: ComponentProps<'kbd'>) {
  return (
    <kbd
      className={cn(
        'inline-flex h-5 min-w-5 items-center justify-center rounded-sm border border-border bg-muted px-1 font-mono text-[0.7rem] font-medium text-muted-foreground',
        className,
      )}
      {...props}
    />
  );
}
