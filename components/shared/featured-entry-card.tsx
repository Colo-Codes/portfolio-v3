import type { ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { CTALabel } from '@/components/shared/cta-link';
import { cn } from '@/lib/utils';

interface FeaturedEntryCardProps {
  href: string;
  imageSrc: string;
  imageAlt: string;
  title: string;
  description: string;
  ctaLabel: string;
  meta: ReactNode;
  trailingMeta?: ReactNode;
  className?: string;
  titleClassName?: string;
  descriptionClassName?: string;
  imageSizes?: string;
  imagePriority?: boolean;
  accent?: 'primary' | 'secondary';
}

export const FeaturedEntryCard = ({
  href,
  imageSrc,
  imageAlt,
  title,
  description,
  ctaLabel,
  meta,
  trailingMeta,
  className,
  titleClassName,
  descriptionClassName,
  imageSizes = '(max-width: 1024px) 100vw, 33vw',
  imagePriority = false,
  accent = 'primary',
}: FeaturedEntryCardProps) => (
  <Link href={href} className={cn('group block', className)}>
    <div className='grid lg:grid-cols-3 gap-0 bg-muted border border-border overflow-hidden'>
      <div className='lg:col-span-1 aspect-square lg:aspect-auto min-h-[400px] lg:min-h-[600px] bg-muted overflow-hidden relative'>
        <Image
          src={imageSrc}
          alt={imageAlt}
          fill
          className='object-cover group-hover:scale-110 transition-transform duration-700'
          sizes={imageSizes}
          priority={imagePriority}
        />
        <div
          className={cn(
            'absolute inset-0 border-l-4 transition-colors',
            accent === 'secondary'
              ? 'border-secondary/20 group-hover:border-secondary/40'
              : 'border-primary/20 group-hover:border-primary/40',
          )}
        />
      </div>

      <div className='lg:col-span-2 flex flex-col justify-center p-8 lg:p-16'>
        <div className='flex items-center gap-3 mb-6'>{meta}</div>

        <h2
          className={cn(
            'font-serif headline text-3xl lg:text-5xl font-bold mb-6 lg:mb-8 leading-tight transition-colors',
            accent === 'secondary'
              ? 'group-hover:text-secondary'
              : 'group-hover:text-primary',
            titleClassName,
          )}>
          {title}
        </h2>

        <p
          className={cn(
            'text-lg lg:text-xl text-muted-foreground leading-relaxed mb-8 max-w-2xl',
            descriptionClassName,
          )}>
          {description}
        </p>

        <div className='flex items-center gap-6 pt-4'>
          <CTALabel accent={accent}>{ctaLabel}</CTALabel>
          {trailingMeta}
        </div>
      </div>
    </div>
  </Link>
);
