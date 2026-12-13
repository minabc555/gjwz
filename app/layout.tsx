import type { Metadata } from 'next';
import Link from 'next/link';
import { siteConfig } from '@/lib/site';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: `${siteConfig.name} - ${siteConfig.slogan}`,
    template: `%s - ${siteConfig.name}`,
  },
  description: siteConfig.description,
  openGraph: {
    title: `${siteConfig.name} - ${siteConfig.slogan}`,
    description: siteConfig.description,
    type: 'website',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>
        <header className="site-header">
          <div className="container">
            <div className="header-top">
              <Link href="/" className="logo"><span className="logo-mark">工</span>工具集市</Link>
              <nav className="header-menu">
                <Link href="/">全部工具</Link>
                <Link href="/blog/">文章</Link>
                <Link href="/about/">关于</Link>
              </nav>
              <Link href="/blog/" className="header-login">写文章</Link>
            </div>
            <nav className="header-cats">
              <Link href="/#hot" className="active">全部在线工具</Link>
              <Link href="/#daily">日常</Link>
              <Link href="/#image">图片</Link>
              <Link href="/#pdf">PDF</Link>
              <Link href="/#text">文档</Link>
              <Link href="/#media">音频</Link>
              <Link href="/#media">视频</Link>
              <Link href="/#daily">财务</Link>
              <Link href="/#dev">计算</Link>
              <Link href="/#dev">程序员</Link>
              <Link href="/#image">设计/前端</Link>
              <Link href="/#text">文字</Link>
              <Link href="/#reference">对照表</Link>
              <Link href="/#daily">趣味</Link>
            </nav>
          </div>
        </header>
        <main>{children}</main>
        <footer className="site-footer">
          <div className="container">
            <div className="footer-links">
              <Link href="/about/">关于我们</Link>
              <Link href="/privacy/">隐私政策</Link>
              <Link href="/contact/">联系我们</Link>
              <Link href="/blog/">文章</Link>
            </div>
            <div className="footer-copy">
              © 2026 {siteConfig.name} · {siteConfig.slogan} · 多数工具在浏览器本地处理，不上传文件
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
