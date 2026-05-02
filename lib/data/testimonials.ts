import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';

export interface Testimonial {
  id: string;
  name: string;
  role: string;
  quote: string;
  quoteParagraphs: string[];
  imageUrl: string | null;
  /** Short bold takeaway shown as the card headline */
  headline: string;
  /** Phrase from the quote to highlight in cyan accent */
  highlight: string;
  linkedinUrl: string;
}

const contentDir = path.join(process.cwd(), 'content/testimonials');

type TestimonialFrontmatter = Omit<Testimonial, 'quote' | 'quoteParagraphs'> & {
  quote: string | string[];
};

const normalizeQuoteParagraphs = (quote: string | string[]): string[] => {
  if (Array.isArray(quote)) {
    return quote.map(paragraph => paragraph.trim()).filter(Boolean);
  }

  return quote
    .split(/\n\s*\n/g)
    .map(paragraph => paragraph.trim())
    .filter(Boolean);
};

export function getAllTestimonials(): Testimonial[] {
  return fs
    .readdirSync(contentDir)
    .filter(f => f.endsWith('.md'))
    .map(f => {
      const { data } = matter(
        fs.readFileSync(path.join(contentDir, f), 'utf-8'),
      );
      const frontmatter = data as TestimonialFrontmatter;
      const quoteParagraphs = normalizeQuoteParagraphs(frontmatter.quote);
      const idFromFileName = path.basename(f, '.md');
      const imageFileName = `${idFromFileName}.png`;
      const imagePath = path.join(contentDir, imageFileName);
      const imageUrl = fs.existsSync(imagePath)
        ? `/testimonials/${imageFileName}`
        : null;

      return {
        ...frontmatter,
        quote: quoteParagraphs.join('\n\n'),
        quoteParagraphs,
        imageUrl,
      };
    })
    .sort((a, b) => Number(b.id) - Number(a.id));
}

export const testimonials = getAllTestimonials();
