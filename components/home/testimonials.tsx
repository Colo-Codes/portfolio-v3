'use client';

import { motion } from 'framer-motion';
import Image from 'next/image';
import { useState } from 'react';
import { LinkedinIcon } from '@/components/shared/brand-icons';
import { CTAButton } from '@/components/shared/cta-button';
import { CTALink } from '@/components/shared/cta-link';
import { type Testimonial } from '@/lib/data/testimonials';

function HighlightedQuote({
  quote,
  phrase,
}: {
  quote: string;
  phrase: string;
}) {
  if (!phrase) return <>{quote}</>;
  const lower = quote.toLowerCase();
  const idx = lower.indexOf(phrase.toLowerCase());
  if (idx === -1) return <>{quote}</>;

  const before = quote.slice(0, idx);
  const match = quote.slice(idx, idx + phrase.length);
  const after = quote.slice(idx + phrase.length);
  return (
    <>
      {before}
      <span className='text-cyan font-medium'>{match}</span>
      {after}
    </>
  );
}

function getInitials(name: string) {
  return name
    .split(' ')
    .map(p => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

function TestimonialCard({ t, index }: { t: Testimonial; index: number }) {
  const quoteParagraphs =
    t.quoteParagraphs.length > 0 ? t.quoteParagraphs : [t.quote];
  const highlightedParagraphIndex = quoteParagraphs.findIndex(paragraph =>
    paragraph.toLowerCase().includes(t.highlight.toLowerCase()),
  );

  return (
    <motion.article
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-50px' }}
      transition={{ delay: (index % 3) * 0.08, duration: 0.5, ease: 'easeOut' }}
      className='group relative bg-card border border-border hover:border-cyan/50 transition-colors duration-300'>
      {/* Subtle top accent on hover */}
      <div className='absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-cyan/0 to-transparent group-hover:via-cyan/60 transition-colors duration-300' />

      <div className='p-7 lg:p-8'>
        {/* Header */}
        <div className='mb-5'>
          <div className='flex items-center gap-3'>
            <div className='relative w-10 h-10 rounded-full bg-gradient-to-br from-cyan/15 to-magenta/15 border border-border flex items-center justify-center flex-shrink-0 overflow-hidden'>
              {t.imageUrl ? (
                <Image
                  src={t.imageUrl}
                  alt={`${t.name} profile photo`}
                  fill
                  className='object-cover'
                  sizes='40px'
                />
              ) : (
                <span className='font-serif text-sm font-semibold text-foreground'>
                  {getInitials(t.name)}
                </span>
              )}
            </div>
            <div className='min-w-0'>
              <p className='font-semibold text-sm text-foreground truncate'>
                {t.name}
              </p>
              <p className='text-xs text-muted-foreground truncate'>{t.role}</p>
            </div>
          </div>
        </div>

        {/* Headline - the bold takeaway */}
        <p className='font-serif text-xl lg:text-[22px] leading-snug mb-5 text-foreground text-balance'>
          {t.headline}
        </p>

        {/* Divider */}
        <div className='h-px bg-border mb-5 group-hover:bg-cyan/20 transition-colors duration-300' />

        {/* Quote with cyan highlight */}
        <blockquote className='text-sm leading-relaxed text-muted-foreground mb-6 space-y-4'>
          {quoteParagraphs.map((paragraph, paragraphIndex) => {
            const shouldHighlight =
              paragraphIndex === highlightedParagraphIndex;

            return (
              <p key={`${t.id}-paragraph-${paragraphIndex}`}>
                {paragraphIndex === 0 ? (
                  <span className='text-foreground/40 font-serif text-base'>
                    &ldquo;
                  </span>
                ) : null}
                {shouldHighlight ? (
                  <HighlightedQuote quote={paragraph} phrase={t.highlight} />
                ) : (
                  paragraph
                )}
                {paragraphIndex === quoteParagraphs.length - 1 ? (
                  <span className='text-foreground/40 font-serif text-base'>
                    &rdquo;
                  </span>
                ) : null}
              </p>
            );
          })}
        </blockquote>

        {/* Footer CTA */}
        <div className='border-t border-border pt-4 group-hover:border-cyan/20 transition-colors duration-300'>
          <CTALink
            href={t.linkedinUrl}
            external
            icon={null}
            leadingIcon={<LinkedinIcon className='h-5 w-5' />}
            className='text-xs uppercase tracking-[0.14em] text-muted-foreground hover:text-cyan'>
            Read it on LinkedIn
          </CTALink>
        </div>
      </div>
    </motion.article>
  );
}

interface TestimonialsProps {
  testimonials: Testimonial[];
}

type TestimonialGridItem =
  | { type: 'testimonial'; value: Testimonial }
  | { type: 'load-more' };

function MasonryGrid({
  items,
  onLoadMore,
}: {
  items: TestimonialGridItem[];
  onLoadMore: () => void;
}) {
  return (
    <div className='columns-1 md:columns-2 lg:columns-3 [column-gap:1.5rem] lg:[column-gap:2rem]'>
      {items.map((item, index) => (
        <div
          key={item.type === 'testimonial' ? item.value.id : 'load-more'}
          className='break-inside-avoid mb-6 lg:mb-8'>
          {item.type === 'testimonial' ? (
            <TestimonialCard t={item.value} index={index} />
          ) : (
            <div className='group relative bg-card border border-border transition-colors duration-300 p-7 lg:p-8 flex items-center justify-center min-h-52'>
              <CTAButton type='button' onClick={onLoadMore}>
                Load more
              </CTAButton>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

export function Testimonials({ testimonials }: TestimonialsProps) {
  const initialVisibleCount = 5;
  const [showAllTestimonials, setShowAllTestimonials] = useState(false);
  const visibleTestimonials = showAllTestimonials
    ? testimonials
    : testimonials.slice(0, initialVisibleCount);
  const hasMoreTestimonials =
    testimonials.length > initialVisibleCount && !showAllTestimonials;

  const handleLoadMoreClick = () => {
    setShowAllTestimonials(true);
  };
  const masonryItems: TestimonialGridItem[] = visibleTestimonials.map(
    value => ({
      type: 'testimonial',
      value,
    }),
  );

  if (hasMoreTestimonials) {
    masonryItems.push({ type: 'load-more' });
  }

  return (
    <section className='relative isolate py-24 lg:py-32 bg-background overflow-hidden'>
      <div
        aria-hidden='true'
        className='absolute inset-0 -z-10 pointer-events-none'>
        <div className='absolute -top-[10%] left-[15%] w-[55%] h-[45%] rounded-full bg-cyan blur-[160px] opacity-[0.035]' />
        {/* Decorative grid lines */}
        <div className='absolute top-0 left-1/4 bottom-0 w-px bg-foreground opacity-[0.03]' />
        <div className='absolute top-0 right-1/4 bottom-0 w-px bg-foreground opacity-[0.03]' />
      </div>

      <div className='container mx-auto px-6 lg:px-12 relative'>
        {/* Header */}
        <div className='mb-16 lg:mb-20 max-w-3xl'>
          <div className='flex items-center gap-4 mb-6'>
            <div className='divider-accent' />
            <span className='text-xs uppercase tracking-wider text-muted-foreground font-medium'>
              Testimonials
            </span>
          </div>
          <h2 className='font-serif headline-lg mb-5 text-balance'>
            What colleagues say about working with me
          </h2>
          <p className='text-muted-foreground text-lg max-w-xl text-pretty'>
            Feedback from people I&apos;ve worked with across software teams,
            delivery, and technical collaboration.
          </p>
        </div>

        <MasonryGrid items={masonryItems} onLoadMore={handleLoadMoreClick} />
      </div>
    </section>
  );
}
