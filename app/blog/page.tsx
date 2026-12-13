import type { Metadata } from 'next';
import Link from 'next/link';
import { getAllPosts } from '@/lib/posts';

export const dynamic = 'force-static';

export const metadata: Metadata = {
  title: '文章',
  description: '站点文章与随笔。',
};

export default function BlogIndex() {
  const posts = getAllPosts();

  return (
    <div className="container tool-page">
      <div className="crumb"><Link href="/">首页</Link> / 文章</div>
      <h1 className="tool-title">文章</h1>
      <p className="tool-desc">工具解决具体问题，文章记录背后的想法。</p>

      {posts.length === 0 ? (
        <div className="empty-result">还没有文章。在 content/posts/ 下新建 .md 文件即可发布。</div>
      ) : (
        <div className="post-list">
          {posts.map((post) => (
            <Link key={post.slug} href={`/blog/${post.slug}/`} className="post-card">
              <div className="post-card-date">{post.date}</div>
              <h2>{post.title}</h2>
              <p>{post.description}</p>
              <div className="post-tags">
                {post.tags.map((tag) => <span className="post-tag" key={tag}>{tag}</span>)}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
