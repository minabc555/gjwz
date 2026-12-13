'use client';

import Link from 'next/link';
import { Construction, ShieldCheck, HardDriveDownload } from 'lucide-react';
import { getTool } from '@/lib/tools';
import { r2Url } from '@/lib/site';

/** 占位工具页：URL 与 SEO 已就绪，功能待补。会展示 R2 资源位提示。 */
export default function PlannedTool({ slug }: { slug: string }) {
  const tool = getTool(slug);
  const asset = r2Url(tool?.r2Asset);

  return (
    <>
      <div className="notice">
        <h3><Construction size={16} style={{ verticalAlign: '-2px', marginRight: 6 }} />这个工具正在建设中</h3>
        <p>页面 URL 与搜索引擎收录已就绪。功能实现后，在注册表中把状态改为 <code>ready</code> 并在组件映射里挂上实现即可上线。</p>
      </div>

      {asset && (
        <div className="notice">
          <h3><HardDriveDownload size={16} style={{ verticalAlign: '-2px', marginRight: 6 }} />大文件资源位（R2）</h3>
          <p>「{tool?.name}」首次使用需从 R2 懒加载模型，资源地址：<code>{asset}</code>。需在 R2 配置 CORS 才可在浏览器跨域加载。</p>
        </div>
      )}

      <div className="tool-panel">
        <span className="privacy-note"><ShieldCheck size={14} />设计目标：纯浏览器本地处理，文件不上传服务器</span>
        <p style={{ color: 'var(--muted)', fontSize: 14, margin: 0 }}>
          你可以先看看 <Link href="/" style={{ color: 'var(--primary)' }}>已经可用的工具</Link>，带「可用」标记的都可直接运行。
        </p>
      </div>
    </>
  );
}
