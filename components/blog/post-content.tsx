'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import Image from 'next/image';
import { type Post } from '@/lib/data/posts';
import { BackLink, CTALink } from '@/components/shared/cta-link';
import { FilterTagLink } from '@/components/shared/filter-tag-link';
import { ArticleLayout } from '@/components/shared/article-layout';
import { BLOG_TOC_DESKTOP_SCROLL_OFFSET } from '@/lib/constants';
import { getBlogFilterHref } from '@/lib/filter-links';
import type { ParsedArticle } from '@/lib/markdown/sections';

interface PostContentProps {
  post: Post;
  article: ParsedArticle;
  relatedPosts: Post[];
}

export function PostContent({ post, article, relatedPosts }: PostContentProps) {
  return (
    <article className='relative'>
      {/* Cover Image - Full Width */}
      <div className='relative w-full h-[50vh] md:h-[60vh] mt-12 md:mt-20'>
        <Image
          src={post.coverImage}
          alt={post.title}
          fill
          className='object-cover'
          priority
          sizes='100vw'
        />
        <div className='absolute inset-0 bg-gradient-to-t from-background via-background/10 to-transparent' />
      </div>

      {/* Hero Section - Editorial Style */}
      <header className='relative pb-0 lg:pb-16 -mt-32 pt-8'>
        <div className='absolute top-0 left-0 w-px h-32 bg-gradient-to-b from-transparent via-cyan to-transparent' />

        <div className='container mx-auto px-6 lg:px-12'>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8 }}
            className='max-w-5xl'>
            <div className='flex items-center gap-6 mb-12'>
              <BackLink href='/blog'>Blog</BackLink>
              <span className='w-px h-4 bg-border' />
              <div className='flex flex-wrap items-center gap-2'>
                {post.categories.map(category => (
                  <FilterTagLink
                    key={category}
                    href={getBlogFilterHref(category)}
                    ariaLabel={`View all ${category} articles`}>
                    {category}
                  </FilterTagLink>
                ))}
              </div>
            </div>

            <h1 className='font-serif headline-lg mb-8 max-w-5xl text-balance'>
              {post.title}
            </h1>

            <p className='text-xl md:text-2xl text-muted-foreground max-w-2xl leading-relaxed mb-12'>
              {post.excerpt}
            </p>

            <div className='flex flex-wrap items-center gap-8 pt-8 border-t border-border'>
              <div className='flex items-center gap-4'>
                <div className='relative w-12 h-12 rounded-full overflow-hidden ring-2 ring-cyan/20'>
                  <Image
                    src='/images/profile-mirrored.webp'
                    alt='Damian Demasi'
                    fill
                    className='object-cover object-[60%_0%]'
                  />
                </div>
                <div>
                  <p className='font-medium'>Damian Demasi</p>
                  <p className='text-sm text-muted-foreground'>
                    Software Engineer & AI systems builder
                  </p>
                </div>
              </div>

              <div className='hidden md:block w-px h-8 bg-border' />

              <div className='flex items-center gap-6 text-sm text-muted-foreground'>
                <time dateTime={post.date}>
                  {new Date(post.date).toLocaleDateString('en-AU', {
                    month: 'long',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </time>
              </div>
            </div>
          </motion.div>
        </div>
      </header>

      <ArticleLayout
        article={article}
        basePath={`/content/blog/${post.slug}`}
        accent='cyan'
        keyTakeaways={post.keyTakeaways}
        desktopScrollOffset={BLOG_TOC_DESKTOP_SCROLL_OFFSET}
      />

      {/* Related Posts */}
      {relatedPosts.length > 0 && (
        <section className='py-20 border-t border-border'>
          <div className='container mx-auto px-6 lg:px-12'>
            <div className='max-w-6xl'>
              <div className='flex items-center gap-4 mb-12'>
                <div className='w-8 h-px bg-cyan' />
                <h2 className='text-xs font-mono uppercase tracking-wider text-muted-foreground'>
                  Continue Reading
                </h2>
              </div>

              <div className='grid md:grid-cols-2 gap-8'>
                {relatedPosts.map((relatedPost, i) => (
                  <motion.article
                    key={relatedPost.slug}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.1 }}
                    className='group flex gap-5 p-5 border border-border hover:border-cyan/50 transition-colors h-full'>
                    <Link
                      href={`/blog/${relatedPost.slug}`}
                      className='w-24 h-24 shrink-0 relative border border-border overflow-hidden'
                      aria-label={`Read article: ${relatedPost.title}`}
                      tabIndex={-1}>
                      <Image
                        src={relatedPost.coverImage}
                        alt={relatedPost.title}
                        fill
                        className='object-cover group-hover:scale-105 transition-transform duration-500'
                        sizes='96px'
                      />
                    </Link>
                    <div className='flex flex-col min-w-0'>
                      <div className='flex flex-wrap gap-2 mb-2'>
                        {relatedPost.categories.map(category => (
                          <FilterTagLink
                            key={category}
                            href={getBlogFilterHref(category)}
                            ariaLabel={`View all ${category} articles`}>
                            {category}
                          </FilterTagLink>
                        ))}
                      </div>
                      <Link href={`/blog/${relatedPost.slug}`}>
                        <h3 className='font-serif headline text-lg font-semibold mb-2 group-hover:text-cyan transition-colors line-clamp-2'>
                          {relatedPost.title}
                        </h3>
                      </Link>
                      <p className='text-muted-foreground text-sm line-clamp-2 mb-3'>
                        {relatedPost.excerpt}
                      </p>
                      <CTALink
                        href={`/blog/${relatedPost.slug}`}
                        className='mt-auto'>
                        Read article
                      </CTALink>
                    </div>
                  </motion.article>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}
    </article>
  );
}
