import type { MetadataRoute } from 'next';
import { tools } from '@/lib/tools';
import { getAllPosts } from '@/lib/posts';
import { siteConfig } from '@/lib/site';

export const dynamic = 'force-static';

/** 构建时生成 sitemap.xml，收录每个工具独立 URL */
export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteConfig.url.replace(/\/$/, '');
  const now = new Date();
  return [
    { url: base + '/', lastModified: now, changeFrequency: 'weekly', priority: 1 },
    { url: base + '/blog/', lastModified: now, changeFrequency: 'weekly', priority: 0.7 },
    { url: base + '/about/', lastModified: now, changeFrequency: 'monthly', priority: 0.5 },
    { url: base + '/privacy/', lastModified: now, changeFrequency: 'yearly', priority: 0.3 },
    { url: base + '/contact/', lastModified: now, changeFrequency: 'yearly', priority: 0.3 },
    ...tools.map((t) => ({
      url: `${base}/tools/${t.slug}/`,
      lastModified: now,
      changeFrequency: 'monthly' as const,
      priority: t.featured ? 0.8 : 0.6,
    })),
    ...getAllPosts().map((p) => ({
      url: `${base}/blog/${p.slug}/`,
      lastModified: new Date(p.date || now),
      changeFrequency: 'monthly' as const,
      priority: 0.6,
    })),
  ];
}
