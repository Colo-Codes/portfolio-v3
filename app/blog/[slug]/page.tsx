import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Navbar } from '@/components/layout/navbar';
import { Footer } from '@/components/layout/footer';
import { PostContent } from '@/components/blog/post-content';
import { getPostBySlug, getAllPosts, type Post } from '@/lib/data/posts';
import { parseArticle } from '@/lib/markdown/sections';

interface BlogPostPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: BlogPostPageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = getPostBySlug(slug);

  if (!post) {
    return { title: 'Post Not Found' };
  }

  return {
    title: post.title,
    description: post.excerpt,
    openGraph: {
      title: post.title,
      description: post.excerpt,
      type: 'article',
      publishedTime: post.date,
      tags: post.categories,
    },
  };
}

export const dynamicParams = false;

export async function generateStaticParams() {
  const posts = getAllPosts();
  return posts.map(post => ({
    slug: post.slug,
  }));
}

export default async function BlogPostPage({ params }: BlogPostPageProps) {
  const { slug } = await params;
  const post = getPostBySlug(slug);

  if (!post) {
    notFound();
  }

  const article = parseArticle(post.body);

  const relatedPosts = getAllPosts()
    .filter(
      (p: Post) =>
        p.slug !== post.slug &&
        p.categories.some(category => post.categories.includes(category)),
    )
    .slice(0, 2);

  return (
    <>
      <Navbar />
      <main className='isolate min-h-screen'>
        <PostContent
          post={post}
          article={article}
          relatedPosts={relatedPosts}
        />
      </main>
      <Footer />
    </>
  );
}
