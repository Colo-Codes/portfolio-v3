type ShortcutEvent = Pick<
  KeyboardEvent,
  'key' | 'metaKey' | 'ctrlKey' | 'altKey' | 'shiftKey'
>;

// Cmd+K and Ctrl+K are both accepted on every platform, so external keyboards
// and remote desktops behave the same way.
export function isPaletteShortcut(event: ShortcutEvent): boolean {
  return (
    event.key?.toLowerCase() === 'k' &&
    (event.metaKey || event.ctrlKey) &&
    !event.altKey &&
    !event.shiftKey
  );
}

export function getShortcutLabel(userAgent: string): string {
  return /mac|iphone|ipad|ipod/i.test(userAgent) ? '⌘K' : 'Ctrl K';
}
