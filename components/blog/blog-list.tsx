'use client';

import { useMemo } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { FeaturedEntryCard } from '@/components/shared/featured-entry-card';
import { FilterTagLink } from '@/components/shared/filter-tag-link';
import { CTALink } from '@/components/shared/cta-link';
import { SectionFilterBar } from '@/components/shared/section-filter-bar';
import { getBlogFilterHref, getBlogPageHref } from '@/lib/filter-links';
import { type Post } from '@/lib/data/posts';

const POSTS_PER_PAGE = 11; // 1 featured + 2 highlighted + 8 normal

interface BlogListProps {
  posts: Post[];
}

export function BlogList({ posts: allPosts }: BlogListProps) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const categories = useMemo(
    () => ['All', ...new Set(allPosts.flatMap(post => post.categories))],
    [allPosts],
  );

  const categoryFromUrl = searchParams.get('category');
  const selectedCategory =
    categoryFromUrl && categories.includes(categoryFromUrl)
      ? categoryFromUrl
      : 'All';

  const filteredPosts =
    selectedCategory === 'All'
      ? allPosts
      : allPosts.filter(post => post.categories.includes(selectedCategory));

  const totalPages = Math.max(
    1,
    Math.ceil(filteredPosts.length / POSTS_PER_PAGE),
  );
  const pageFromUrl = Number(searchParams.get('page'));
  const currentPage =
    Number.isInteger(pageFromUrl) &&
    pageFromUrl >= 1 &&
    pageFromUrl <= totalPages
      ? pageFromUrl
      : 1;
  const startIndex = (currentPage - 1) * POSTS_PER_PAGE;
  const paginatedPosts = filteredPosts.slice(
    startIndex,
    startIndex + POSTS_PER_PAGE,
  );

  const featuredPost = paginatedPosts[0];
  const highlightedPosts = paginatedPosts.slice(1, 3);
  const normalPosts = paginatedPosts.slice(3);

  const handleCategoryChange = (category: string) => {
    const nextHref = getBlogFilterHref(category);

    if (pathname === '/blog') {
      router.replace(nextHref, { scroll: false });
    }
  };

  const goToPage = (page: number) => {
    if (pathname !== '/blog') return;
    router.replace(getBlogPageHref(selectedCategory, page), { scroll: false });
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div className='container mx-auto px-6 lg:px-12 py-12 lg:py-20'>
      {/* Header */}
      <div className='max-w-3xl mb-16'>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className='text-xs uppercase tracking-wider text-primary mb-4'>
          Blog
        </motion.p>
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className='font-serif headline-lg mb-6'>
          Frontend, AI, and developer systems
        </motion.h1>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className='text-lg text-muted-foreground'>
          Technical articles, guides, and experiments on React, Next.js,
          AI-assisted development, and practical AI systems.
        </motion.p>
      </div>

      {categories.length > 1 && (
        <SectionFilterBar
          label='Articles'
          options={categories}
          selected={selectedCategory}
          onSelect={handleCategoryChange}
        />
      )}

      {/* Featured Post - Magazine Cover Style */}
      {featuredPost && (
        <motion.article
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className='mb-20'>
          <FeaturedEntryCard
            href={`/blog/${featuredPost.slug}`}
            imageSrc={featuredPost.coverImage}
            imageAlt={featuredPost.title}
            title={featuredPost.title}
            description={featuredPost.excerpt}
            ctaLabel='Read article'
            imagePriority
            meta={
              <>
                <div className='flex flex-wrap items-center gap-2'>
                  {featuredPost.categories.map(category => (
                    <FilterTagLink
                      key={category}
                      href={getBlogFilterHref(category)}
                      ariaLabel={`View all ${category} articles`}>
                      {category}
                    </FilterTagLink>
                  ))}
                </div>
                <span className='w-1 h-1 bg-primary rounded-full' />
                <span className='text-xs text-muted-foreground font-mono uppercase tracking-wider'>
                  {new Date(featuredPost.date).toLocaleDateString('en-AU', {
                    month: 'short',
                    day: 'numeric',
                    year: '2-digit',
                  })}
                </span>
              </>
            }
          />
        </motion.article>
      )}

      {/* Highlighted Posts - Two columns with larger thumbnails */}
      {highlightedPosts.length > 0 && (
        <div className='grid md:grid-cols-2 gap-8 lg:gap-12 mb-24'>
          {highlightedPosts.map((post, index) => (
            <motion.article
              key={post.slug}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 + index * 0.1 }}
              className='group flex flex-col'>
              {/* Large Thumbnail */}
              <Link
                href={`/blog/${post.slug}`}
                className='block aspect-[16/10] bg-muted border border-border overflow-hidden mb-4 relative'
                aria-label={`Read article: ${post.title}`}
                tabIndex={-1}>
                <Image
                  src={post.coverImage}
                  alt={post.title}
                  fill
                  className='object-cover group-hover:scale-105 transition-transform duration-500'
                  sizes='(max-width: 768px) 100vw, 50vw'
                />
                <div className='absolute inset-0 bg-gradient-to-t from-background/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity' />
              </Link>

              {/* Content */}
              <div className='flex flex-col flex-1'>
                {/* Tag & Date */}
                <div className='flex items-center gap-3 mb-2 flex-wrap'>
                  {post.categories.map(category => (
                    <FilterTagLink
                      key={category}
                      href={getBlogFilterHref(category)}
                      ariaLabel={`View all ${category} articles`}>
                      {category}
                    </FilterTagLink>
                  ))}
                  <span className='text-xs text-muted-foreground'>
                    {new Date(post.date).toLocaleDateString('en-AU', {
                      month: 'short',
                      day: 'numeric',
                    })}
                  </span>
                </div>

                {/* Title */}
                <Link href={`/blog/${post.slug}`}>
                  <h3 className='font-serif headline text-xl lg:text-2xl font-semibold mb-2 group-hover:text-primary transition-colors leading-snug'>
                    {post.title}
                  </h3>
                </Link>

                {/* Excerpt */}
                <p className='text-sm text-muted-foreground line-clamp-2 mb-4'>
                  {post.excerpt}
                </p>

                <CTALink href={`/blog/${post.slug}`}>Read article</CTALink>
              </div>
            </motion.article>
          ))}
        </div>
      )}

      {/* Normal Posts - Two columns with smaller thumbnails */}
      {normalPosts.length > 0 && (
        <div className='grid md:grid-cols-2 gap-6 lg:gap-8 mb-16'>
          {normalPosts.map((post, index) => (
            <motion.article
              key={post.slug}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 + index * 0.1 }}
              className='group flex gap-5'>
              {/* Thumbnail - Smaller */}
              <Link
                href={`/blog/${post.slug}`}
                className='w-28 h-20 lg:w-36 lg:h-24 flex-shrink-0 bg-muted border border-border overflow-hidden relative'
                aria-label={`Read article: ${post.title}`}
                tabIndex={-1}>
                <Image
                  src={post.coverImage}
                  alt={post.title}
                  fill
                  className='object-cover group-hover:scale-105 transition-transform duration-500'
                  sizes='144px'
                />
              </Link>

              {/* Content */}
              <div className='flex-1 min-w-0 flex flex-col'>
                {/* Tag & Date */}
                <div className='flex items-center gap-3 mb-2 flex-wrap'>
                  {post.categories.map(category => (
                    <FilterTagLink
                      key={category}
                      href={getBlogFilterHref(category)}
                      ariaLabel={`View all ${category} articles`}>
                      {category}
                    </FilterTagLink>
                  ))}
                  <span className='text-xs text-muted-foreground'>
                    {new Date(post.date).toLocaleDateString('en-AU', {
                      month: 'short',
                      day: 'numeric',
                    })}
                  </span>
                </div>

                {/* Title */}
                <Link href={`/blog/${post.slug}`}>
                  <h3 className='font-serif headline text-lg lg:text-xl font-semibold mb-2 group-hover:text-primary transition-colors leading-snug line-clamp-2'>
                    {post.title}
                  </h3>
                </Link>

                <CTALink href={`/blog/${post.slug}`}>Read article</CTALink>
              </div>
            </motion.article>
          ))}
        </div>
      )}

      {filteredPosts.length === 0 && (
        <div className='text-center py-20'>
          <p className='text-muted-foreground'>
            No posts found in this category.
          </p>
        </div>
      )}

      {/* Pagination */}
      {filteredPosts.length > POSTS_PER_PAGE && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7 }}
          className='flex items-center justify-center gap-4 pt-8 border-t border-border'>
          <button
            onClick={() => goToPage(Math.max(1, currentPage - 1))}
            disabled={currentPage === 1}
            className='flex items-center gap-2 px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition-colors'>
            <ChevronLeft className='h-4 w-4' />
            Previous
          </button>

          <div className='flex items-center gap-2'>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
              <button
                key={page}
                onClick={() => goToPage(page)}
                className={`w-10 h-10 flex items-center justify-center text-sm font-mono transition-colors cursor-pointer ${
                  currentPage === page
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                }`}>
                {String(page).padStart(2, '0')}
              </button>
            ))}
          </div>

          <button
            onClick={() => goToPage(Math.min(totalPages, currentPage + 1))}
            disabled={currentPage === totalPages}
            className='flex items-center gap-2 px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition-colors'>
            Next
            <ChevronRight className='h-4 w-4' />
          </button>
        </motion.div>
      )}
    </div>
  );
}
