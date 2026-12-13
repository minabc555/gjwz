/**
 * 站点常量 —— 部署前改这里的域名
 *
 * NEXT_PUBLIC_SITE_URL  站点正式域名（用于 sitemap / canonical）
 * NEXT_PUBLIC_BASE_PATH 站点子路径，GitHub Pages 项目仓库需要（如 /gjwz）；
 *                       Cloudflare Pages 根域名部署时留空
 */
export const siteConfig = {
  name: '工具集市',
  slogan: '打开即用的在线工具箱',
  description:
    '免费在线工具集合，涵盖 PDF、图片、音视频、文字、编程开发等 300+ 实用工具，多数在浏览器本地处理，无需上传文件，安全高效。',
  // 部署到 Cloudflare Pages 后改成你的域名，用于 sitemap / canonical
  url: process.env.NEXT_PUBLIC_SITE_URL || 'https://example.pages.dev',
  // 部署到 R2 自定义域名的公共地址，放大体积 WASM / AI 模型。没有就留空。
  r2Domain: process.env.NEXT_PUBLIC_R2_DOMAIN || '',
  // 站点子路径，GitHub Pages 项目仓库形如 https://<user>.github.io/<repo>/
  basePath: (process.env.NEXT_PUBLIC_BASE_PATH || '').replace(/\/$/, ''),
};

/** 拼接 R2 资源完整地址；未配置返回空串，调用方需处理降级 */
export function r2Url(key?: string): string {
  if (!key || !siteConfig.r2Domain) return '';
  return `${siteConfig.r2Domain.replace(/\/$/, '')}/${key.replace(/^\//, '')}`;
}

/** 站点完整根地址（域名 + 子路径），用于 sitemap / robots */
export function siteOrigin(): string {
  return siteConfig.url.replace(/\/$/, '') + siteConfig.basePath;
}
