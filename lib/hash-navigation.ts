/** Returns true for a link to a home page section, such as `/#about`. */
export const isHomeSectionHref = (href: string) => href.startsWith('/#');

/**
 * Scrolls to a home page section such as `/#about` when the user is already
 * on the home page. Returns false when the router should handle the link.
 */
export function scrollToHomeSection(href: string, pathname: string): boolean {
  if (!isHomeSectionHref(href) || pathname !== '/') return false;

  const sectionId = href.replace('/#', '');
  const section = document.getElementById(sectionId);

  if (!section) {
    window.location.hash = sectionId;
    return true;
  }

  section.scrollIntoView({ behavior: 'smooth', block: 'start' });
  window.history.replaceState(null, '', `/#${sectionId}`);
  return true;
}
