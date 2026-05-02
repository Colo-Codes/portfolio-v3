'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import Image from 'next/image';
import { CTALink } from '@/components/shared/cta-link';
import { FilterTagLink } from '@/components/shared/filter-tag-link';
import { getBlogFilterHref } from '@/lib/filter-links';
import { type Post } from '@/lib/data/posts';

interface LatestPostsProps {
  posts: Post[];
}

export function LatestPosts({ posts }: LatestPostsProps) {
  const featuredPost = posts[0];
  const otherPosts = posts.slice(1);

  return (
    <section className='relative isolate py-24 lg:py-32 bg-background overflow-hidden'>
      <div
        aria-hidden='true'
        className='absolute inset-0 -z-10 pointer-events-none'>
        <div className='absolute top-[20%] left-[-8%] w-[45%] h-[60%] rounded-full bg-magenta blur-[150px] opacity-[0.035]' />
      </div>
      <div className='container mx-auto px-6 lg:px-12'>
        {/* Section header */}
        <div className='flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-16'>
          <div>
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className='flex items-center gap-4 mb-5'>
              <div className='divider-accent' />
              <span className='text-xs uppercase tracking-wider text-muted-foreground font-medium'>
                Blog
              </span>
            </motion.div>
            <div className='space-y-4'>
              <motion.h2
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className='font-serif headline-lg'>
                Blog posts
              </motion.h2>
              <p className='text-lg text-muted-foreground max-w-lg leading-relaxed'>
                Notes, guides, and experiments from my software engineering
                journey and my transition into AI engineering.
              </p>
            </div>
          </div>
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}>
            <CTALink href='/blog'>View all articles</CTALink>
          </motion.div>
        </div>

        {/* Posts layout */}
        <div className='grid lg:grid-cols-2 gap-12 lg:gap-16'>
          {/* Featured post */}
          {featuredPost && (
            <motion.article
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className='group'>
              <Link href={`/blog/${featuredPost.slug}`} className='block'>
                {/* Cover Image */}
                <div className='aspect-4/3 bg-card border border-border mb-6 overflow-hidden relative'>
                  <Image
                    src={featuredPost.coverImage}
                    alt={featuredPost.title}
                    fill
                    className='object-cover group-hover:scale-105 transition-transform duration-500'
                    sizes='(max-width: 1024px) 100vw, 50vw'
                  />
                </div>

                <div className='flex items-center gap-3 mb-4 flex-wrap'>
                  {featuredPost.categories.map(category => (
                    <FilterTagLink
                      key={category}
                      href={getBlogFilterHref(category)}
                      ariaLabel={`View all ${category} articles`}>
                      {category}
                    </FilterTagLink>
                  ))}
                  <span className='text-sm text-muted-foreground'>
                    {new Date(featuredPost.date).toLocaleDateString('en-AU', {
                      month: 'long',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </span>
                </div>

                <h3 className='font-serif headline text-2xl lg:text-3xl font-semibold mb-4 group-hover:text-primary transition-colors'>
                  {featuredPost.title}
                </h3>

                <p className='text-muted-foreground leading-relaxed mb-4 line-clamp-3'>
                  {featuredPost.excerpt}
                </p>
              </Link>
              <CTALink href={`/blog/${featuredPost.slug}`}>
                Read article
              </CTALink>
            </motion.article>
          )}

          {/* Other posts */}
          <div className='space-y-16'>
            {otherPosts.map((post, index) => (
              <motion.article
                key={post.slug}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className='group'>
                <div className='flex gap-5'>
                  {/* Thumbnail */}
                  <Link
                    href={`/blog/${post.slug}`}
                    className='w-20 h-20 lg:w-24 lg:h-24 shrink-0 bg-muted border border-border overflow-hidden relative'>
                    <Image
                      src={post.coverImage}
                      alt={post.title}
                      fill
                      className='object-cover group-hover:scale-150 transition-transform duration-500'
                      sizes='96px'
                    />
                  </Link>

                  <div className='flex-1 pb-6 border-b border-border group-hover:border-primary/30 transition-colors'>
                    <div className='flex items-center gap-3 mb-2 flex-wrap'>
                      {post.categories.map(category => (
                        <FilterTagLink
                          key={category}
                          href={getBlogFilterHref(category)}
                          ariaLabel={`View all ${category} articles`}
                          className='text-[10px] px-2 py-0.5'>
                          {category}
                        </FilterTagLink>
                      ))}
                    </div>

                    <h3 className='font-serif headline text-2xl font-semibold mb-1 group-hover:text-primary transition-colors line-clamp-2'>
                      <Link href={`/blog/${post.slug}`}>{post.title}</Link>
                    </h3>

                    <p className='text-sm text-muted-foreground leading-relaxed line-clamp-1'>
                      {post.excerpt}
                    </p>

                    <CTALink href={`/blog/${post.slug}`} className='mt-4'>
                      Read article
                    </CTALink>
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
