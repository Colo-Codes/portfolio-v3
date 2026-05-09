import Link from 'next/link';
import { Calendar, Clock } from 'lucide-react';
import { CTALabel } from '@/components/shared/cta-link';
import { FilterTagLink } from '@/components/shared/filter-tag-link';
import { getBlogFilterHref } from '@/lib/filter-links';
import { type Post } from '@/lib/data/posts';
import { umamiTrackProps } from '@/lib/analytics';

interface PostCardProps {
  post: Post;
  featured?: boolean;
}

export function PostCard({ post, featured = false }: PostCardProps) {
  const trackingProps = umamiTrackProps('post-click', {
    slug: post.slug,
    featured: featured ? 'true' : 'false',
  });

  if (featured) {
    return (
      <Link
        href={`/blog/${post.slug}`}
        className='block group'
        {...trackingProps}>
        <article className='relative grid lg:grid-cols-2 gap-8 p-8 rounded-2xl bg-card border border-border hover:border-primary/50 transition-all overflow-hidden'>
          {/* Background gradient */}
          <div className='absolute inset-0 bg-gradient-to-br from-cyan-glow/50 to-magenta-glow/50 opacity-0 group-hover:opacity-100 transition-opacity' />

          {/* Image placeholder */}
          <div className='relative aspect-video lg:aspect-square rounded-xl overflow-hidden bg-muted'>
            <div className='absolute inset-0 bg-gradient-to-br from-cyan/30 to-magenta/30 flex items-center justify-center'>
              <span className='font-serif text-6xl font-bold text-foreground/10'>
                {post.title.charAt(0)}
              </span>
            </div>
          </div>

          {/* Content */}
          <div className='relative flex flex-col justify-center'>
            <div className='flex flex-wrap gap-2 mb-4'>
              {post.categories.map(category => (
                <FilterTagLink
                  key={category}
                  href={getBlogFilterHref(category)}
                  ariaLabel={`View all ${category} articles`}
                  className='px-3 py-1 rounded-full text-xs font-mono bg-primary/10 text-primary border-transparent'>
                  {category}
                </FilterTagLink>
              ))}
            </div>

            <h2 className='font-serif headline text-2xl md:text-3xl lg:text-4xl font-bold mb-4 group-hover:text-primary transition-colors'>
              {post.title}
            </h2>

            <p className='text-muted-foreground mb-6 line-clamp-3'>
              {post.excerpt}
            </p>

            <div className='flex items-center gap-4 text-sm text-muted-foreground mb-6'>
              <span className='flex items-center gap-1'>
                <Calendar className='h-4 w-4' />
                {new Date(post.date).toLocaleDateString('en-AU', {
                  month: 'long',
                  day: 'numeric',
                  year: 'numeric',
                })}
              </span>
            </div>

            <CTALabel>Read Article</CTALabel>
          </div>
        </article>
      </Link>
    );
  }

  return (
    <Link
      href={`/blog/${post.slug}`}
      className='block group h-full'
      {...trackingProps}>
      <article className='h-full flex flex-col p-6 rounded-xl bg-card border border-border hover:border-primary/50 transition-all'>
        {/* Image placeholder */}
        <div className='aspect-video rounded-lg overflow-hidden bg-muted mb-4'>
          <div className='w-full h-full bg-gradient-to-br from-cyan/20 to-magenta/20 flex items-center justify-center'>
            <span className='font-serif text-4xl font-bold text-foreground/10'>
              {post.title.charAt(0)}
            </span>
          </div>
        </div>

        {/* Content */}
        <div className='flex-1 flex flex-col'>
          <div className='flex flex-wrap gap-2 mb-3'>
            {post.categories.map(category => (
              <FilterTagLink
                key={category}
                href={getBlogFilterHref(category)}
                ariaLabel={`View all ${category} articles`}
                className='px-2.5 py-1 rounded-full text-xs font-mono bg-primary/10 text-primary border-transparent'>
                {category}
              </FilterTagLink>
            ))}
          </div>

          <h3 className='font-serif headline text-xl font-bold mb-2 group-hover:text-primary transition-colors line-clamp-2'>
            {post.title}
          </h3>

          <p className='text-sm text-muted-foreground mb-4 line-clamp-2 flex-1'>
            {post.excerpt}
          </p>

          <div className='flex items-center gap-3 text-xs text-muted-foreground mt-auto pt-4 border-t border-border'>
            <span className='flex items-center gap-1'>
              <Calendar className='h-3 w-3' />
              {new Date(post.date).toLocaleDateString('en-AU', {
                month: 'short',
                day: 'numeric',
              })}
            </span>
          </div>
        </div>
      </article>
    </Link>
  );
}
