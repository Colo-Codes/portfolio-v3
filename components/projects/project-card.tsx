import Link from 'next/link';
import { ExternalLink, GitFork } from 'lucide-react';
import { type Project } from '@/lib/data/projects';
import { TechBadge } from '@/components/shared/tech-badge';
import { CTALink } from '@/components/shared/cta-link';
import { umamiTrackProps } from '@/lib/analytics';

interface ProjectCardProps {
  project: Project;
}

export function ProjectCard({ project }: ProjectCardProps) {
  return (
    <article className='group h-full flex flex-col rounded-2xl bg-card border border-border overflow-hidden hover:border-primary/50 transition-all hover:shadow-lg hover:shadow-primary/5'>
      {/* Image */}
      <div className='relative aspect-video bg-muted overflow-hidden'>
        <div className='absolute inset-0 bg-gradient-to-br from-cyan/30 to-magenta/30 flex items-center justify-center'>
          <span className='font-serif text-6xl font-bold text-foreground/10'>
            {project.title.charAt(0)}
          </span>
        </div>

        {/* Overlay on hover */}
        <div className='absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-4'>
          {project.liveUrl && (
            <a
              href={project.liveUrl}
              target='_blank'
              rel='noopener noreferrer'
              className='p-3 rounded-full bg-white text-black hover:bg-primary hover:text-primary-foreground transition-colors'
              aria-label={`Visit ${project.title}`}
              {...umamiTrackProps('project-live-click', {
                slug: project.slug,
                location: 'card',
              })}>
              <ExternalLink className='h-5 w-5' />
            </a>
          )}
          {project.repoUrl && (
            <a
              href={project.repoUrl}
              target='_blank'
              rel='noopener noreferrer'
              className='p-3 rounded-full bg-white text-black hover:bg-primary hover:text-primary-foreground transition-colors'
              aria-label={`View ${project.title} repository`}
              {...umamiTrackProps('project-repo-click', {
                slug: project.slug,
                location: 'card',
              })}>
              <GitFork className='h-5 w-5' />
            </a>
          )}
          {project.githubUrl && (
            <a
              href={project.githubUrl}
              target='_blank'
              rel='noopener noreferrer'
              className='p-3 rounded-full bg-white text-black hover:bg-primary hover:text-primary-foreground transition-colors'
              aria-label={`View ${project.title} on GitHub`}
              {...umamiTrackProps('project-github-click', {
                slug: project.slug,
                location: 'card',
              })}>
              <GitFork className='h-5 w-5' />
            </a>
          )}
        </div>

        {/* Categories badge row */}
        <div className='absolute top-4 left-4 flex flex-wrap gap-1.5 max-w-[85%]'>
          {project.categories.map(category => (
            <span
              key={category}
              className='px-3 py-1 rounded-full text-xs font-mono bg-background/80 backdrop-blur-sm text-foreground'>
              {category}
            </span>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className='flex-1 flex flex-col p-6'>
        <h3 className='font-serif headline text-2xl font-bold mb-2 group-hover:text-primary transition-colors'>
          <Link
            href={`/projects/${project.slug}`}
            {...umamiTrackProps('project-click', {
              slug: project.slug,
              location: 'card-title',
            })}>
            {project.title}
          </Link>
        </h3>

        <p className='text-muted-foreground mb-4 flex-1'>
          {project.description}
        </p>

        {/* Tech Stack */}
        <div className='flex flex-wrap gap-2 mb-6'>
          {project.techStack.slice(0, 5).map(tech => (
            <TechBadge key={tech} tech={tech} />
          ))}
          {project.techStack.length > 5 && (
            <span className='px-2.5 py-1 text-xs text-muted-foreground'>
              +{project.techStack.length - 5} more
            </span>
          )}
        </div>

        {/* Actions */}
        <div className='flex items-center gap-4 pt-4 border-t border-border'>
          <CTALink
            href={`/projects/${project.slug}`}
            trackEvent='project-click'
            trackData={{ slug: project.slug, location: 'card-cta' }}>
            View Case Study
          </CTALink>
        </div>
      </div>
    </article>
  );
}
