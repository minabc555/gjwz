import type { Metadata } from 'next';
import Link from 'next/link';
import { siteConfig } from '@/lib/site';

export const metadata: Metadata = {
  title: '隐私政策 - ' + siteConfig.name,
  description: `${siteConfig.name}隐私政策：我们重视您的隐私，多数工具在浏览器本地处理，不上传您的文件与数据。`,
  alternates: { canonical: '/privacy/' },
};

export default function PrivacyPage() {
  return (
    <div className="container tool-page">
      <nav className="crumb"><Link href="/">首页</Link> / 隐私政策</nav>
      <h1 className="tool-title">隐私政策</h1>
      <div className="tool-doc">
        <p>更新日期：2026 年 12 月 13 日</p>
        <p>{siteConfig.name}（以下简称"本站"）重视您的隐私。本政策说明我们如何收集、使用和保护您的信息。</p>
        <h3>1. 数据处理方式</h3>
        <p>本站大多数工具采用纯前端技术，在您的浏览器本地完成数据处理。您上传的文件、输入的文本内容不会被发送到我们的服务器。少数需要下载人工智能模型或调用大文件的工具，会在页面上明确提示，资源从公共 CDN 或对象存储加载。</p>
        <h3>2. 信息收集</h3>
        <p>本站不需要注册账号，不主动收集您的个人身份信息。我们可能使用匿名统计数据（如页面访问量）来了解站点使用情况，这些数据不包含可识别个人身份的内容。</p>
        <h3>3. Cookie 与广告</h3>
        <p>为支持站点免费运营，本站在未来可能接入 Google AdSense 等广告服务。第三方广告商可能使用 Cookie 来展示个性化广告。您可以通过浏览器设置管理或禁用 Cookie。Google 的广告与 Cookie 使用政策请参照其官方说明。</p>
        <h3>4. 数据安全</h3>
        <p>由于多数数据在本地处理，您的数据安全主要由您自身的设备环境决定。我们建议使用 modern 浏览器并及时更新以获得最佳安全保障。</p>
        <h3>5. 政策更新</h3>
        <p>我们可能适时更新本隐私政策，更新后的版本会发布在本页面。</p>
        <h3>6. 联系我们</h3>
        <p>如对隐私政策有疑问，请通过 <Link href="/contact/" style={{ color: 'var(--primary)' }}>联系页面</Link> 与我们沟通。</p>
      </div>
    </div>
  );
}
