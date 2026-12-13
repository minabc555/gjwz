import type { Metadata } from 'next';
import Link from 'next/link';
import { siteConfig } from '@/lib/site';

export const metadata: Metadata = {
  title: '联系我们 - ' + siteConfig.name,
  description: `联系${siteConfig.name}：工具建议、功能反馈、合作咨询。`,
  alternates: { canonical: '/contact/' },
};

export default function ContactPage() {
  return (
    <div className="container tool-page">
      <nav className="crumb"><Link href="/">首页</Link> / 联系我们</nav>
      <h1 className="tool-title">联系我们</h1>
      <div className="tool-doc">
        <p>感谢使用 {siteConfig.name}。我们非常欢迎您的反馈与建议，您的每一条意见都能帮助我们把工具做得更好。</p>
        <h3>反馈类型</h3>
        <p><strong>工具建议</strong> —— 希望增加某个工具，或现有工具有改进空间。</p>
        <p><strong>问题反馈</strong> —— 遇到工具无法使用、结果异常等情况。</p>
        <p><strong>合作咨询</strong> —— 内容合作、广告合作等事宜。</p>
        <h3>联系方式</h3>
        <p>您可以发送邮件至：<strong>contact@toolsmarket.example</strong>（示例邮箱，部署前请替换为真实邮箱）。</p>
        <p>我们会在收到反馈后尽快回复。由于本站为免费公益性质项目，回复可能存在延迟，敬请谅解。</p>
        <p>在反馈问题时，建议附上：使用的工具名称、浏览器类型与版本、问题复现步骤，以便我们更快定位。</p>
      </div>
      <div className="related">
        <Link href="/" className="btn btn-primary">返回首页</Link>
      </div>
    </div>
  );
}
