'use client';

import { motion } from 'framer-motion';
import Image from 'next/image';
import { CTALink } from '@/components/shared/cta-link';
import { aboutStats } from '@/lib/data/stats';

const techStack = {
  frontend: [
    'React',
    'Next.js',
    'TypeScript',
    'Tailwind CSS',
    'Magento / Adobe Commerce',
    'BigCommerce',
  ],
  backend: [
    'Vercel',
    'Supabase',
    'Convex',
    'PostgreSQL',
    'Python',
    'Ruby on Rails',
  ],
  ai: ['Anthropic API', 'OpenAI API', 'Hugging Face'],
  tools: [
    'Git',
    'Figma',
    'Vercel',
    'Docker',
    'GitLab',
    'Bitbucket',
    'GitHub',
    'Cursor',
    'Claude Code',
    'OpenAI Codex',
  ],
};

export function AboutSection() {
  return (
    <section
      id='about'
      className='relative isolate py-24 lg:py-32 scroll-mt-16 bg-muted overflow-hidden'>
      <div
        aria-hidden='true'
        className='absolute inset-0 -z-10 pointer-events-none'>
        <div className='absolute top-[10%] -right-[10%] w-[45%] h-[55%] rounded-full bg-magenta blur-[150px] opacity-[0.035]' />
        <div className='absolute -bottom-[10%] -left-[5%] w-[35%] h-[40%] rounded-full bg-cyan blur-[120px] opacity-[0.03]' />
      </div>
      <div className='container mx-auto px-6 lg:px-12'>
        <div className='grid lg:grid-cols-12 gap-12 lg:gap-20'>
          {/* Left column - sticky */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className='lg:col-span-5 lg:sticky lg:top-24 lg:self-start'>
            <div className='flex items-center gap-4 mb-5'>
              <div className='divider-accent' />
              <span className='text-xs uppercase tracking-wider text-muted-foreground font-medium'>
                About
              </span>
            </div>
            <h2 className='font-serif headline-lg mb-6'>
              The Person
              <br />
              Behind The Code
            </h2>

            {/* Image */}
            <div className='relative mt-8'>
              <div className='aspect-[4/5] relative border border-primary overflow-hidden'>
                <Image
                  src='/images/profile-mirrored.webp'
                  alt='Damian Demasi'
                  fill
                  className='object-cover object-[60%_0%]'
                />
              </div>
              {/* Accent line */}
              <div className='absolute -bottom-4 -right-4 w-24 h-24 border-r-2 border-b-2 border-primary hidden lg:block' />
            </div>
          </motion.div>

          {/* Right column - content */}
          <div className='lg:col-span-7 space-y-12'>
            {/* Bio */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className='space-y-6'>
              <p className='text-xl lg:text-2xl font-serif leading-relaxed'>
                I&apos;m a frontend-focused software engineer based in Adelaide,
                Australia, with 5+ years building production software and 15+
                years across engineering and technology.
              </p>
              <div className='space-y-4 text-muted-foreground leading-relaxed'>
                <p>
                  I currently work as a Software Engineer at{' '}
                  <CTALink
                    href='https://www.aligent.com.au/'
                    external
                    className='text-base text-primary hover:text-primary/80 transition-colors'>
                    Aligent
                  </CTALink>
                  , where I build and maintain frontend systems for ecommerce
                  platforms using React, Next.js, Magento/Adobe Commerce,
                  BigCommerce, and modern development workflows. Before that, I
                  spent three years at{' '}
                  <CTALink
                    href='https://amplify-now.com/'
                    external
                    className='text-base text-primary hover:text-primary/80 transition-colors'>
                    Amplify-Now
                  </CTALink>{' '}
                  building full-stack features for a SaaS product with React and
                  Ruby on Rails.
                </p>
                <p>
                  I&apos;m now moving deeper into AI engineering by building
                  AI-enabled developer workflows, experimenting with agent
                  systems, and writing about tools like Claude Code. My focus is
                  practical AI: systems that help developers understand
                  codebases faster, reduce repetitive work, and ship more
                  reliable software.
                </p>
                <p>
                  Outside of work, I build side projects, write about AI tools
                  like Claude Code and AI-assisted development, and experiment
                  with agent systems, including a custom Claude Code-style agent
                  harness. I&apos;m also deepening my AI foundations through
                  courses covering the OpenAI API, LLMOps, Hugging Face, prompt
                  engineering, subagents, and agent skills.
                </p>
                <p>
                  I&apos;m a Telecommunications Engineer with an MBA, originally
                  from Argentina. After moving 12,000+ km to Australia, I
                  rebuilt my career around software. That mix of engineering,
                  business, migration, and software shapes how I think:
                  understand complex systems, make them usable, and build tools
                  that help people do better work.
                </p>
              </div>
            </motion.div>

            {/* Stats */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className='grid grid-cols-2 lg:grid-cols-4 gap-8 py-8 border-y border-border'>
              {aboutStats.map(stat => (
                <div key={stat.label}>
                  <span className='block font-serif text-4xl lg:text-5xl font-bold text-primary'>
                    {stat.value}
                  </span>
                  <span className='text-sm text-muted-foreground mt-2 block'>
                    {stat.label}
                  </span>
                </div>
              ))}
            </motion.div>

            {/* Tech Stack */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className='space-y-8'>
              <h3 className='font-serif headline text-xl font-semibold'>
                Technical Expertise
              </h3>

              <div className='grid sm:grid-cols-2 gap-8'>
                {Object.entries(techStack).map(([category, techs]) => (
                  <div key={category}>
                    <h4 className='text-xs font-mono uppercase tracking-wider text-primary mb-3'>
                      {category}
                    </h4>
                    <div className='flex flex-wrap gap-2'>
                      {techs.map(tech => (
                        <span
                          key={tech}
                          className='text-sm text-muted-foreground hover:text-foreground transition-colors'>
                          {tech}
                          {techs.indexOf(tech) < techs.length - 1 && (
                            <span className='mx-1 text-border'>/</span>
                          )}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
