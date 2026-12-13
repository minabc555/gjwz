import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import ToolRenderer from '@/components/tools/ToolRenderer';
import { tools, getTool } from '@/lib/tools';
import { siteConfig } from '@/lib/site';

/** 构建时为注册表中每个工具生成独立静态页面 */
export function generateStaticParams() {
  return tools.map((t) => ({ slug: t.slug }));
}

/** 每个工具独立 title / description / keywords，SEO 的关键 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const tool = getTool(slug);
  if (!tool) return { title: '工具未找到' };
  const url = `${siteConfig.url}/tools/${tool.slug}/`;
  return {
    title: `${tool.name} - 免费在线工具`,
    description: `${tool.description}免费使用，无需注册，浏览器本地处理。`,
    keywords: [tool.name, ...tool.keywords, '在线工具', '免费工具', tool.name + '在线'],
    alternates: { canonical: `/tools/${tool.slug}/` },
    openGraph: {
      title: `${tool.name} - ${siteConfig.name}`,
      description: tool.description,
      url,
      type: 'article',
      siteName: siteConfig.name,
      locale: 'zh_CN',
    },
    twitter: {
      card: 'summary',
      title: `${tool.name} - ${siteConfig.name}`,
      description: tool.description,
    },
  };
}

export default async function ToolPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const tool = getTool(slug);
  if (!tool) notFound();

  const url = `${siteConfig.url}/tools/${tool.slug}/`;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: tool.name,
    description: tool.description,
    url,
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Web Browser',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'CNY' },
    author: { '@type': 'Organization', name: siteConfig.name, url: siteConfig.url },
  };
  const faqLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: `${tool.name} 是免费的吗？`,
        acceptedAnswer: { '@type': 'Answer', text: `是的，${tool.name} 完全免费使用，无需注册或登录。` },
      },
      {
        '@type': 'Question',
        name: `${tool.name} 会上传我的文件吗？`,
        acceptedAnswer: { '@type': 'Answer', text: '本站多数工具在浏览器本地处理，你的文件和内容不会上传到服务器，保护隐私安全。' },
      },
    ],
  };

  const related = tools
    .filter((t) => t.category === tool.category && t.slug !== tool.slug)
    .slice(0, 8);

  return (
    <div className="container tool-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />

      <nav className="crumb" aria-label="面包屑">
        <Link href="/">首页</Link> / <Link href={`/#${tool.category}`}>{categoryName(tool.category)}</Link> / {tool.name}
      </nav>

      <h1 className="tool-title">{tool.name}</h1>
      <p className="tool-desc">{tool.description}</p>

      <ToolRenderer slug={tool.slug} />

      <div className="tool-doc">
        <h3><span className="doc-icon">📖</span> {tool.name}使用说明</h3>
        {tool.doc?.usage ? (
          tool.doc.usage.map((p, i) => <p key={i}>{p}</p>)
        ) : (
          <>
            <p>{tool.name}是一款免费在线工具，{tool.description}无需安装软件，打开网页即可使用，兼容电脑和手机浏览器。</p>
            <p>使用步骤：在上方输入区填写或上传内容，点击对应功能按钮即可完成处理，结果会显示在输出区，一键复制或下载即可。整个过程在浏览器本地完成，速度快且保护隐私。</p>
            <p>本站工具均免费开放，无广告干扰（ AdSense 合作后可能展示少量展示广告以支持站点运营），不需要注册账号。如果工具对你有帮助，欢迎分享给需要的朋友。</p>
          </>
        )}
      </div>

      <div className="tool-doc">
        <h3><span className="doc-icon">❓</span> 常见问题</h3>
        {tool.doc?.faq ? (
          tool.doc.faq.map(([q, a], i) => (
            <p key={i}><strong>Q：{q}</strong><br />A：{a}</p>
          ))
        ) : (
          <>
            <p><strong>Q：{tool.name} 需要付费吗？</strong><br />A：完全免费，无需注册登录，打开即用。</p>
            <p><strong>Q：数据安全吗？</strong><br />A：多数工具在浏览器本地处理，内容不上传服务器；需要下载模型的工具会在页面明确提示。</p>
            <p><strong>Q：支持手机使用吗？</strong><br />A：支持，页面适配移动端浏览器，随时随地可用。</p>
          </>
        )}
      </div>

      {related.length > 0 && (
        <section className="related">
          <div className="section-head"><h2>相关工具推荐</h2></div>
          <div className="related-grid">
            {related.map((t) => (
              <Link key={t.slug} href={`/tools/${t.slug}/`} className="related-item">
                {t.name}
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function categoryName(cat: string): string {
  const map: Record<string, string> = {
    pdf: 'PDF 工具', image: '图片工具', text: '文字工具', dev: '程序员工具',
    daily: '日常工具', media: '音视频工具', reference: '对照表',
  };
  return map[cat] || '工具';
}
