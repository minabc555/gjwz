import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getAllPosts, getPost } from '@/lib/posts';

export const dynamic = 'force-static';

/** 构建时为每篇文章生成独立静态页 */
export function generateStaticParams() {
  return getAllPosts().map((p) => ({ slug: p.slug }));
}

/** 每篇文章独立 title / description，SEO 用 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) return { title: '文章未找到' };
  return {
    title: post.title,
    description: post.description,
    keywords: [post.title, ...post.tags],
    alternates: { canonical: `/blog/${post.slug}/` },
  };
}

export default async function PostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();

  return (
    <div className="container tool-page">
      <div className="crumb"><Link href="/">首页</Link> / <Link href="/blog/">文章</Link> / {post.title}</div>
      <h1 className="tool-title">{post.title}</h1>
      <p className="tool-desc">{post.date}{post.tags.length ? ' · ' + post.tags.join(' · ') : ''}</p>

      <article className="tool-panel post-body" dangerouslySetInnerHTML={{ __html: post.html }} />

      <div style={{ marginTop: 28 }}>
        <Link href="/blog/" className="header-link">← 返回文章列表</Link>
      </div>
    </div>
  );
}
