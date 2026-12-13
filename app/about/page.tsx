import type { Metadata } from 'next';
import Link from 'next/link';
import { siteConfig } from '@/lib/site';

export const metadata: Metadata = {
  title: '关于我们 - ' + siteConfig.name,
  description: `了解${siteConfig.name}：一个免费的在线工具集合，涵盖 PDF、图片、音视频、文字、编程等 300+ 实用工具。`,
  alternates: { canonical: '/about/' },
};

export default function AboutPage() {
  return (
    <div className="container tool-page">
      <nav className="crumb"><Link href="/">首页</Link> / 关于我们</nav>
      <h1 className="tool-title">关于工具集市</h1>
      <div className="tool-doc">
        <p>工具集市（{siteConfig.name}）是一个致力于提供免费、好用、注重隐私的在线工具平台。我们整理了 {`300+`} 个常用工具，覆盖 PDF 处理、图片编辑、音视频转换、文字处理、编程开发、日常查询等多个场景，打开网页即可使用，无需下载安装。</p>
        <p>我们的核心理念：</p>
        <p><strong>免费开放</strong> —— 所有工具免费使用，不需要注册或登录。</p>
        <p><strong>隐私优先</strong> —— 多数工具在您的浏览器本地运行，文件与内容不上传到服务器。</p>
        <p><strong>持续更新</strong> —— 根据用户反馈不断完善工具功能和使用体验。</p>
        <p><strong>简单高效</strong> —— 界面简洁直观，电脑和手机浏览器均可流畅使用。</p>
      </div>
      <div className="tool-doc">
        <h3>联系我们</h3>
        <p>如有建议、反馈或合作意向，欢迎通过 <Link href="/contact/" style={{ color: 'var(--primary)' }}>联系页面</Link> 与我们沟通。也欢迎阅读我们的 <Link href="/privacy/" style={{ color: 'var(--primary)' }}>隐私政策</Link>。</p>
      </div>
      <div className="related">
        <Link href="/" className="btn btn-primary">浏览全部工具</Link>
      </div>
    </div>
  );
}
