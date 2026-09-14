import type { Metadata, Viewport } from 'next';
import { Geist, Geist_Mono, JetBrains_Mono } from 'next/font/google';
import { ThemeProvider } from '@/components/theme-provider';
import { CommandPaletteProvider } from '@/components/command-palette/command-palette';
import { getAllPosts } from '@/lib/data/posts';
import { getAllProjects } from '@/lib/data/projects';
import './globals.css';
import Script from 'next/script';

const geistSans = Geist({
  subsets: ['latin'],
  variable: '--font-geist-sans',
});

const geistMono = Geist_Mono({
  subsets: ['latin'],
  variable: '--font-geist-mono',
});

const jetBrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jetbrains-mono',
});

const title = 'Damian Demasi | Frontend engineer & AI systems builder';

export const metadata: Metadata = {
  title: {
    default: title,
    template: '%s | Damian Demasi',
  },
  description:
    'Frontend engineer and AI systems builder based in Adelaide, Australia. Building modern web applications and intelligent AI solutions.',
  keywords: [
    'Frontend engineer',
    'AI systems builder',
    'React',
    'Next.js',
    'TypeScript',
    'Claude Code',
    'AI',
    'Web Development',
  ],
  authors: [{ name: 'Damian Demasi' }],
  creator: 'Damian Demasi',
  openGraph: {
    type: 'website',
    locale: 'en_AU',
    siteName: 'Damian Demasi',
    title,
    description:
      'Frontend engineer and AI systems builder based in Adelaide, Australia.',
  },
  twitter: {
    card: 'summary_large_image',
    title,
    description:
      'Frontend engineer and AI systems builder based in Adelaide, Australia.',
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#fafafa' },
    { media: '(prefers-color-scheme: dark)', color: '#0d0d0d' },
  ],
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Only titles and slugs reach the client bundle.
  const paletteProjects = getAllProjects().map(({ slug, title }) => ({
    slug,
    title,
  }));
  const palettePosts = getAllPosts().map(({ slug, title }) => ({ slug, title }));

  return (
    <html
      lang='en'
      suppressHydrationWarning
      data-scroll-behavior='smooth'
      className={`${geistSans.variable} ${geistMono.variable} ${jetBrainsMono.variable}`}>
      <body className='font-sans antialiased bg-background'>
        {process.env.NEXT_PUBLIC_UMAMI_ID && (
          <Script
            src='https://cloud.umami.is/script.js'
            data-website-id={process.env.NEXT_PUBLIC_UMAMI_ID}
            strategy='afterInteractive'
          />
        )}
        <ThemeProvider
          attribute='class'
          defaultTheme='dark'
          enableSystem
          disableTransitionOnChange>
          <CommandPaletteProvider
            projects={paletteProjects}
            posts={palettePosts}>
            {children}
          </CommandPaletteProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
