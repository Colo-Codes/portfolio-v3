// Site-wide links shared by the navbar, footer, home sections and command palette.

export const navItems = [
  { href: '/', label: 'Home' },
  { href: '/blog', label: 'Blog' },
  { href: '/projects', label: 'Projects' },
  { href: '/#about', label: 'About' },
];

export const contactHref = '/#contact';

export const contactEmail = 'work@damiandemasi.com';

export const socialLinks = {
  linkedin: {
    label: 'LinkedIn',
    href: 'https://www.linkedin.com/in/damian-demasi/',
    display: 'linkedin.com/in/damian-demasi/',
  },
  github: {
    label: 'GitHub',
    href: 'https://github.com/colo-codes',
    display: 'github.com/colo-codes',
  },
  x: {
    label: 'X',
    href: 'https://x.com/damiandemasi',
    display: 'x.com/damiandemasi',
  },
} as const;

export type SocialNetwork = keyof typeof socialLinks;
