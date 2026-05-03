import { Metadata } from 'next';
import { Suspense } from 'react';
import { Navbar } from '@/components/layout/navbar';
import { Footer } from '@/components/layout/footer';
import { BlogList } from '@/components/blog/blog-list';
import { getAllPosts } from '@/lib/data/posts';

export const metadata: Metadata = {
  title: 'Blog',
  description:
    'Thoughts on frontend development, AI systems building, and building better software.',
};

export default function BlogPage() {
  const posts = getAllPosts();

  return (
    <>
      <Navbar />
      <main className='relative isolate min-h-screen pt-24 overflow-hidden'>
        <div
          aria-hidden='true'
          className='absolute inset-0 -z-10 pointer-events-none'>
          <div className='absolute -top-[15%] -left-[10%] w-[55%] h-[60%] rounded-full bg-cyan blur-[160px] opacity-[0.04]' />
          <div className='absolute top-[30%] -right-[5%] w-[40%] h-[50%] rounded-full bg-magenta blur-[140px] opacity-[0.03]' />
        </div>
        <Suspense>
          <BlogList posts={posts} />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
