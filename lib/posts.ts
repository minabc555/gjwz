/**
 * 文章数据层 —— 从 content/posts/*.md 读取文章
 *
 * 发文只需：在 content/posts/ 新建一个 .md 文件，写好 frontmatter 和正文。
 * 列表页、详情页、sitemap 都从这里读，新增文章会自动被静态生成。
 */

import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { marked } from 'marked';

const POSTS_DIR = path.join(process.cwd(), 'content', 'posts');

export interface Post {
  slug: string;
  title: string;
  date: string;
  description: string;
  tags: string[];
  /** 渲染好的 HTML 正文 */
  html: string;
}

marked.setOptions({ gfm: true, breaks: true });

/** 读取并解析全部文章，按日期倒序 */
export function getAllPosts(): Post[] {
  if (!fs.existsSync(POSTS_DIR)) return [];
  return fs
    .readdirSync(POSTS_DIR)
    .filter((f) => f.endsWith('.md'))
    .map((f) => {
      const raw = fs.readFileSync(path.join(POSTS_DIR, f), 'utf8');
      const { data, content } = matter(raw);
      return {
        slug: f.replace(/\.md$/, ''),
        title: String(data.title ?? f),
        date: String(data.date ?? ''),
        description: String(data.description ?? ''),
        tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
        html: marked.parse(content) as string,
      };
    })
    .sort((a, b) => b.date.localeCompare(a.date));
}

/** 按 slug 取单篇 */
export function getPost(slug: string): Post | undefined {
  return getAllPosts().find((p) => p.slug === slug);
}
