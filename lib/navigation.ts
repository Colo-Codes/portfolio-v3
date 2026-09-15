/**
 * Returns the section id from a home page hash link (`/#about` → `about`),
 * or `null` for any other href.
 */
export function getHashSectionId(href: string): string | null {
  return href.startsWith('/#') ? href.slice(2) : null;
}

/**
 * Smooth-scrolls to a section on the current page and syncs the URL hash.
 * With `focus`, keyboard focus also moves to the section so screen readers
 * continue from there. Returns `false` when the section isn't in the DOM.
 */
export function scrollToSection(
  sectionId: string,
  { focus = false }: { focus?: boolean } = {},
): boolean {
  const section = document.getElementById(sectionId);
  if (!section) return false;

  section.scrollIntoView({ behavior: 'smooth', block: 'start' });
  window.history.replaceState(null, '', `/#${sectionId}`);

  if (focus) {
    if (!section.hasAttribute('tabindex')) section.setAttribute('tabindex', '-1');
    section.focus({ preventScroll: true });
  }

  return true;
}
